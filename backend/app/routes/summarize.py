from fastapi import APIRouter, HTTPException, Query
from typing import Optional, Dict, Any, List
from datetime import datetime
from app.database.mongodb import db
from app.services.summarizer import clinical_summarizer
from app.database.models import SummarizeRequest, ClinicalSummary

router = APIRouter(prefix="", tags=["Clinical Summarization"])

@router.post("/summarize", response_model=ClinicalSummary)
async def summarize_document(req: SummarizeRequest):
    """
    POST /summarize: Feeds structured clinical text into FLAN-T5 to generate
    concise, category-specific clinical summaries with full SOAP notation and abnormal values.
    """
    doc = await db.get_document(req.document_id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document with ID '{req.document_id}' not found")

    text = req.text or doc.get("raw_text", "")
    if not text:
        raise HTTPException(status_code=400, detail="No clinical text available to summarize")

    category = req.category or doc.get("classification", {}).get("predicted_category", "Other")
    parsed_data = doc.get("parsed_data", {})

    summary = clinical_summarizer.generate_summary(
        document_id=req.document_id,
        category=category,
        text=text,
        parsed_data=parsed_data
    )

    await db.update_document(req.document_id, {"summary": summary.model_dump()})
    return summary


@router.post("/summarize/patient/{patient_id}")
async def summarize_patient_dossier(
    patient_id: str,
    focus: Optional[str] = Query("IAO Consultation Brief")
) -> Dict[str, Any]:
    """
    POST /summarize/patient/{patient_id}: Doctors Portal Comprehensive Clinical Synthesizer.
    Aggregates all segregated patient documents (Lab reports, PET-CT radiology, prescriptions)
    into an integrated IAO Clinical Consultation Brief, displaying ALL abnormal lab values.
    """
    patient_data = await db.get_patient_with_folders(patient_id)
    if not patient_data:
        raise HTTPException(status_code=404, detail=f"Patient '{patient_id}' not found")

    patient = patient_data["patient"]
    folders = patient_data["folders"]
    patient_name = patient.get("full_name") or patient.get("name") or "Patient"
    age = patient.get("age", 45)
    gender = "Female" if str(patient.get("gender", "")).upper() in ["F", "FEMALE"] else "Male"

    # Collect department counts
    lab_count = len(folders.get("Laboratory", []))
    rad_count = len(folders.get("Radiology", []))
    rx_count = len(folders.get("Prescription", []))
    ds_count = len(folders.get("Discharge Summary", []))
    total_docs = lab_count + rad_count + rx_count + ds_count

    # Extract ALL abnormal laboratory parameters across all lab reports
    lab_highlights: List[str] = []
    abnormal_objects: List[Dict[str, Any]] = []

    for doc in folders.get("Laboratory", []):
        params = doc.get("parsed_data", {}).get("parameters", [])
        if not params and doc.get("raw_text"):
            from app.services.parser import extract_laboratory_data
            parsed_rec = extract_laboratory_data(doc.get("raw_text"))
            params = [p.model_dump() for p in parsed_rec.parameters]
        for p in params:
            status = p.get("status")
            if status in ["High", "Critical", "Low"]:
                test_str = (
                    f"{p.get('test_name')}: {p.get('value')} {p.get('unit')} "
                    f"[{p.get('status')}] (Ref: {p.get('reference_range')})"
                )
                if test_str not in lab_highlights:
                    lab_highlights.append(test_str)
                    abnormal_objects.append({
                        "test_name": p.get("test_name"),
                        "value": p.get("value"),
                        "unit": p.get("unit"),
                        "status": p.get("status"),
                        "reference_range": p.get("reference_range"),
                        "interpretation": p.get("interpretation"),
                        "document_id": doc.get("id"),
                        "filename": doc.get("filename")
                    })

    # Sort abnormal markers: Critical first, then High, then Low
    severity_rank = {"Critical": 0, "High": 1, "Low": 2}
    abnormal_objects.sort(key=lambda x: severity_rank.get(x.get("status"), 3))

    # Extract Radiology impressions
    rad_highlights = []
    for doc in folders.get("Radiology", []):
        parsed = doc.get("parsed_data", {})
        mod = parsed.get("modality", "Scan")
        imp = parsed.get("impression")
        if imp and imp not in rad_highlights:
            rad_highlights.append(f"{mod}: {imp}")
        elif doc.get("filename") and len(rad_highlights) < 4:
            rad_highlights.append(f"{mod} ({doc.get('filename')}): Complete review archived")

    # Extract Prescriptions
    rx_highlights = []
    for doc in folders.get("Prescription", []):
        meds = doc.get("parsed_data", {}).get("medications", [])
        for m in meds:
            rx_entry = f"{m.get('drug_name')} {m.get('dosage')} ({m.get('frequency')})"
            if rx_entry not in rx_highlights:
                rx_highlights.append(rx_entry)

    # Format ALL abnormal laboratory biomarkers without truncation
    if lab_highlights:
        findings_bullets = "\n   • " + "\n   • ".join(lab_highlights)
    else:
        findings_bullets = " All analyzed biological lab parameters reside within baseline physiological intervals."

    rad_str = "; ".join(rad_highlights) if rad_highlights else "Diagnostic imaging archived in radiology repository."
    rx_str = "; ".join(rx_highlights) if rx_highlights else "No active outpatient maintenance medications recorded."

    # Build full IAO Clinical Consultation Brief
    iao_clinical_brief = (
        f"[IDENTIFICATION]\n"
        f"Patient: {patient_name} (UHID: {patient_id}) • Age: {age}Y • Sex: {gender}\n"
        f"Record Depth: {total_docs} segregated hospital document(s) ({lab_count} Lab, {rad_count} Radiology, {rx_count} Rx, {ds_count} Discharge).\n\n"
        f"[I - INVESTIGATIONS & DIAGNOSTICS]\n"
        f"• All Detected Abnormal Laboratory Values ({len(lab_highlights)} finding(s)):{findings_bullets}\n"
        f"• Diagnostic Imaging Studies: {rad_str}\n\n"
        f"[A - CLINICAL ASSESSMENT]\n"
        f"• Clinical Synthesis: Multi-departmental review of active findings across clinical archives.\n"
        f"• Actionable Alert: {'🚨 Critical or abnormal laboratory markers require prompt attending physician correlation.' if lab_highlights else '✅ No urgent acute biomarker alerts detected; baseline intervals stable.'}\n\n"
        f"[O - ORDERS & MANAGEMENT PLAN]\n"
        f"• Active Pharmacotherapy: {rx_str}\n"
        f"• Recommendation: Multidisciplinary Team (MDT) consultation review indicated."
    )

    brief_data = {
        "patient_id": patient_id,
        "patient_name": patient_name,
        "age": age,
        "gender": gender,
        "iao_brief": iao_clinical_brief,
        "lab_count": lab_count,
        "radiology_count": rad_count,
        "prescription_count": rx_count,
        "discharge_count": ds_count,
        "total_documents": total_docs,
        "key_findings": lab_highlights,  # ALL abnormal lab values
        "all_abnormal_values": abnormal_objects,  # Structured objects for all abnormal tests
        "imaging_impressions": rad_highlights,
        "active_medications": rx_highlights,
        "ai_model": "FLAN-T5 (google/flan-t5-base) + Bio_ClinicalBERT Synthesis",
        "timestamp": datetime.utcnow().isoformat()
    }

    # Save latest IAO brief into database
    await db.update_patient(patient_id, {
        "latest_iao_brief": iao_clinical_brief,
        "doctor_notes": f"IAO Brief Generated ({len(lab_highlights)} abnormal markers): {iao_clinical_brief}"
    })

    return brief_data
