from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from datetime import datetime
from app.database.mongodb import db
from app.database.models import (
    PatientProfile, PatientCreateRequest, DoctorNotesUpdateRequest
)
from app.config import UPLOAD_DIR, TARGET_CATEGORIES, PATIENT_STORAGE_QUOTA_BYTES

router = APIRouter(prefix="/patients", tags=["Patient Directory & Doctor Panel"])


def get_patient_storage_used_bytes(patient_id: str) -> int:
    """Calculate total disk space used by a patient's uploaded files."""
    patient_dir = UPLOAD_DIR / patient_id
    if not patient_dir.exists():
        return 0
    return sum(f.stat().st_size for f in patient_dir.rglob('*') if f.is_file())

@router.post("", response_model=Dict[str, Any])
async def create_patient(req: PatientCreateRequest):
    """
    POST /patients: Hospital Admin creates a new patient profile.
    Automatically generates a unique Patient ID (e.g. PAT-2026-0003) if not provided,
    creates physical category folders under uploads/{patient_id}/, and records the profile.
    """
    patient_id = req.patient_id
    if not patient_id or patient_id.strip() == "":
        patient_id = await db.generate_patient_id()

    # Create physical segregated folders on disk for this patient
    for cat in TARGET_CATEGORIES:
        folder_dir = UPLOAD_DIR / patient_id / cat
        folder_dir.mkdir(parents=True, exist_ok=True)

    patient_dict = {
        "patient_id": patient_id,
        "full_name": req.full_name,
        "name": req.full_name,
        "age": req.age,
        "gender": req.gender,
        "blood_group": req.blood_group or "O+",
        "phone": req.phone or "+1 (555) 000-0000",
        "email": req.email or "",
        "address": req.address or "General Ward",
        "allergies": req.allergies or [],
        "chronic_conditions": req.chronic_conditions or [],
        "emergency_contact": req.emergency_contact or "",
        "doctor_notes": req.initial_clinical_notes or "",
        "created_at": datetime.utcnow().isoformat(),
        "created_by": "hospital_admin"
    }

    saved_id = await db.save_patient(patient_dict)

    return {
        "status": "success",
        "message": f"Patient profile created with generated ID '{saved_id}'.",
        "patient": patient_dict
    }


@router.get("", response_model=List[Dict[str, Any]])
async def list_patients(search: Optional[str] = Query(None)):
    """
    GET /patients: Lists all patient profiles with their linked document count
    and category breakdowns. Supports search by ID or name.
    """
    patients = await db.list_patients()
    all_docs = await db.list_documents()

    # Map document counts per patient
    doc_count_map = {}
    for d in all_docs:
        pid = d.get("patient_id")
        if pid:
            doc_count_map[pid] = doc_count_map.get(pid, 0) + 1

    enriched = []
    for p in patients:
        pid = p.get("patient_id")
        p_copy = dict(p)
        p_copy["total_documents"] = doc_count_map.get(pid, 0)
        # Attach storage usage
        used_bytes = get_patient_storage_used_bytes(pid)
        p_copy["storage_used_bytes"] = used_bytes
        p_copy["storage_used_gb"] = round(used_bytes / (1024 ** 3), 3)
        p_copy["storage_quota_gb"] = 2.0
        p_copy["storage_pct"] = round(used_bytes / PATIENT_STORAGE_QUOTA_BYTES * 100, 1) if PATIENT_STORAGE_QUOTA_BYTES else 0
        enriched.append(p_copy)

    if search:
        s = search.lower().strip().replace(" ", "").replace("-", "")
        enriched = [
            p for p in enriched
            if s in p.get("patient_id", "").lower().replace("-", "")
            or s in p.get("full_name", "").lower().replace(" ", "")
            or s in p.get("name", "").lower().replace(" ", "")
            or s in p.get("phone", "").lower().replace(" ", "").replace("-", "").replace("+", "").replace("(", "").replace(")", "")
        ]

    return enriched


@router.get("/generate-id")
async def get_next_patient_id():
    """
    GET /patients/generate-id: Generates a new unique Patient ID for the Admin registration form.
    """
    new_id = await db.generate_patient_id()
    return {"generated_patient_id": new_id}


@router.get("/{patient_id}/folders")
@router.get("/{patient_id}")
async def get_patient_profile_and_folders(patient_id: str):
    """
    GET /patients/{patient_id} and /patients/{patient_id}/folders:
    Retrieves complete patient profile along with all foreign-key linked documents
    segregated into categorized folders.
    """
    res = await db.get_patient_with_folders(patient_id)
    if not res:
        raise HTTPException(status_code=404, detail=f"Patient '{patient_id}' not found.")
    # Attach storage info to patient sub-object
    if res.get("patient"):
        pid = res["patient"].get("patient_id", patient_id)
        used_bytes = get_patient_storage_used_bytes(pid)
        res["patient"]["storage_used_bytes"] = used_bytes
        res["patient"]["storage_used_gb"] = round(used_bytes / (1024 ** 3), 3)
        res["patient"]["storage_quota_gb"] = 2.0
        res["patient"]["storage_pct"] = round(used_bytes / PATIENT_STORAGE_QUOTA_BYTES * 100, 1) if PATIENT_STORAGE_QUOTA_BYTES else 0
    return res


@router.get("/{patient_id}/summary")
async def get_patient_doctor_summary(patient_id: str):
    """
    GET /patients/{patient_id}/summary: Doctor Panel endpoint.
    Searches patient by ID and synthesizes a comprehensive clinical summary
    across all segregated folders (Labs, Prescriptions, Radiology, Discharge Summaries).
    """
    folder_data = await db.get_patient_with_folders(patient_id)
    if not folder_data:
        raise HTTPException(status_code=404, detail=f"Patient with ID '{patient_id}' not found.")

    patient = folder_data["patient"]
    folders = folder_data["folders"]
    total_docs = folder_data["total_documents"]

    # 1. Synthesize Laboratory Diagnostics
    lab_docs = folders.get("Laboratory", [])
    abnormal_markers = []
    for doc in lab_docs:
        params = doc.get("parsed_data", {}).get("parameters", [])
        if not params and doc.get("raw_text"):
            from app.services.parser import extract_laboratory_data
            parsed_rec = extract_laboratory_data(doc.get("raw_text"))
            params = [p.model_dump() for p in parsed_rec.parameters]
        for p in params:
            if p.get("status") in ["Low", "High", "Critical"]:
                abnormal_markers.append({
                    "test_name": p.get("test_name"),
                    "value": p.get("value"),
                    "unit": p.get("unit"),
                    "status": p.get("status"),
                    "reference_range": p.get("reference_range"),
                    "date": doc.get("upload_timestamp", "")[:10]
                })

    # 2. Synthesize Active Prescriptions
    rx_docs = folders.get("Prescription", [])
    active_medications = []
    for doc in rx_docs:
        meds = doc.get("parsed_data", {}).get("medications", [])
        for m in meds:
            active_medications.append({
                "drug_name": m.get("drug_name"),
                "dosage": m.get("dosage"),
                "frequency": m.get("frequency"),
                "duration": m.get("duration"),
                "possible_indication": m.get("possible_indication"),
                "prescribed_date": doc.get("upload_timestamp", "")[:10]
            })

    # 3. Synthesize Radiology Studies
    rad_docs = folders.get("Radiology", [])
    radiology_summaries = []
    for doc in rad_docs:
        parsed = doc.get("parsed_data", {})
        radiology_summaries.append({
            "modality": parsed.get("modality", "Imaging"),
            "body_part": parsed.get("body_part", "Thorax"),
            "impression": parsed.get("impression", "Unremarkable"),
            "findings_count": len(parsed.get("findings", [])),
            "date": doc.get("upload_timestamp", "")[:10]
        })

    # 4. Synthesize Discharge Summaries
    dc_docs = folders.get("Discharge Summary", [])
    discharge_summaries = []
    for doc in dc_docs:
        parsed = doc.get("parsed_data", {})
        discharge_summaries.append({
            "diagnosis": parsed.get("primary_diagnosis", "Inpatient Stay"),
            "admission_date": parsed.get("admission_date"),
            "discharge_date": parsed.get("discharge_date"),
            "condition": parsed.get("discharge_condition", "Stable")
        })

    # 5. Generate Structured Holistic Doctor Brief (IAO - Investigation, Assessment, Orders)
    p_name = patient.get('full_name') or patient.get('name') or "Unknown"
    p_age = patient.get('age', 45)
    p_gender = "Female" if str(patient.get('gender', '')).upper() in ["F", "FEMALE"] else "Male"

    # Investigations (I)
    inv_lines = []
    if abnormal_markers:
        critical_count = sum(1 for a in abnormal_markers if a.get("status") == "Critical")
        all_abnormal_formatted = [f"{a['test_name']} ({a['value']} {a.get('unit', '')} - {a['status']})" for a in abnormal_markers]
        inv_lines.append(f"All Laboratory Alerts ({len(abnormal_markers)} abnormal parameter(s), {critical_count} critical): {'; '.join(all_abnormal_formatted)}.")
    elif lab_docs:
        inv_lines.append("Laboratory assays: Documented tests reside within baseline biological intervals.")
    else:
        inv_lines.append("Laboratory assays: No laboratory reports on file.")

    if radiology_summaries:
        rad_parts = [f"{r['modality']} ({r['date']}): {r['impression']}" for r in radiology_summaries]
        inv_lines.append(f"Diagnostic Imaging: {'; '.join(rad_parts)}.")
    elif rad_docs:
        inv_lines.append("Diagnostic Imaging: Scans recorded in radiology repository.")
    else:
        inv_lines.append("Diagnostic Imaging: No imaging studies on file.")

    # Assessment (A)
    assessment_lines = []
    if discharge_summaries:
        ds = discharge_summaries[0]
        assessment_lines.append(f"Primary Inpatient Diagnosis: {ds.get('diagnosis', 'Inpatient Stay')} (Condition: {ds.get('condition', 'Stable')}).")
    if abnormal_markers:
        assessment_lines.append("Diagnostic Status: Active clinical anomalies noted requiring physician monitoring.")
    else:
        assessment_lines.append("Diagnostic Status: Clinically stable across current records.")

    # Orders & Plan (O)
    orders_lines = []
    if active_medications:
        top_meds = [f"{m['drug_name']} {m['dosage']} ({m['frequency']})" for m in active_medications[:3]]
        orders_lines.append(f"Active Pharmacotherapy: {', '.join(top_meds)}.")
    else:
        orders_lines.append("Active Pharmacotherapy: No active outpatient medications recorded.")
    orders_lines.append("Follow-up / Recommendation: Continue scheduled clinical monitoring and MDT review.")

    # Compose clean up-to-date IAO Brief incorporating all abnormal biomarkers
    holistic_summary = (
        f"[IDENTIFICATION]\n"
        f"Patient: {p_name} (UHID: {patient.get('patient_id')}) • Age: {p_age}Y • Sex: {p_gender}.\n"
        f"Record Depth: {total_docs} segregated hospital document(s) across {len([k for k, v in folders.items() if len(v) > 0])} departments.\n\n"
        f"[I - INVESTIGATIONS & DIAGNOSTICS]\n"
        f"• " + "\n• ".join(inv_lines) + "\n\n"
        f"[A - CLINICAL ASSESSMENT]\n"
        f"• " + "\n• ".join(assessment_lines) + "\n\n"
        f"[O - ORDERS & MANAGEMENT PLAN]\n"
        f"• " + "\n• ".join(orders_lines)
    )

    # Save fresh IAO brief to patient profile
    await db.update_patient(patient_id, {
        "latest_iao_brief": holistic_summary
    })

    return {
        "patient": patient,
        "total_documents": total_docs,
        "holistic_clinical_summary": holistic_summary,
        "latest_iao_brief": holistic_summary,
        "iao_structured": {
            "investigations": inv_lines,
            "assessment": assessment_lines,
            "orders": orders_lines
        },
        "abnormal_lab_alerts": abnormal_markers,
        "active_medications": active_medications,
        "radiology_studies": radiology_summaries,
        "discharge_summaries": discharge_summaries,
        "folders": folders
    }


@router.put("/{patient_id}/notes")
async def update_doctor_notes(patient_id: str, req: DoctorNotesUpdateRequest):
    """
    PUT /patients/{patient_id}/notes: Doctor updates clinical attestation notes.
    """
    patient = await db.get_patient(patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail=f"Patient '{patient_id}' not found.")

    timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M")
    new_entry = f"[{timestamp} by {req.doctor_name}]: {req.doctor_notes}"
    existing = patient.get("doctor_notes", "")
    updated_notes = f"{new_entry}\n{existing}" if existing else new_entry

    updated_patient = await db.update_patient(patient_id, {"doctor_notes": updated_notes})
    return {
        "status": "success",
        "message": "Doctor clinical notes recorded successfully.",
        "patient": updated_patient
    }
