import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
from typing import Optional, List, Dict, Any
from app.database.mongodb import db
from app.database.models import DocumentCategory, VerificationStatus, ExtractionSource
from app.services.classifier import clinical_classifier
from app.services.preview import get_or_create_document_preview
from app.services.parser import (
    extract_laboratory_data, extract_prescription_data,
    extract_radiology_data, extract_discharge_data
)
from app.services.summarizer import clinical_summarizer
from app.services.guardrails import evaluate_guardrails

router = APIRouter(prefix="", tags=["Document Repository & Samples"])

@router.get("/documents")
async def list_documents(
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    patient_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None)
) -> List[Dict[str, Any]]:
    """
    GET /documents: Returns list of documents filtered by category,
    verification status, patient ID, or textual search term.
    Enriches with visual image preview URLs.
    """
    docs = await db.list_documents(
        category=category,
        verification_status=status,
        patient_id=patient_id,
        search=search
    )
    for d in docs:
        doc_id = str(d.get("id"))
        d["image_url"] = f"/api/documents/{doc_id}/image"
        d["has_image"] = True
    return docs


@router.get("/documents/{id}")
async def get_document_details(id: str) -> Dict[str, Any]:
    """
    GET /documents/{id}: Returns complete document payload including raw text,
    Bio_ClinicalBERT classification, deterministic parsed records, FLAN-T5 summary,
    and visual image preview URL.
    """
    doc = await db.get_document(id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document '{id}' not found")
    doc["image_url"] = f"/api/documents/{id}/image"
    doc["has_image"] = True
    return doc


@router.get("/documents/{id}/image")
async def get_document_image(id: str):
    """
    GET /documents/{id}/image: Serves high-resolution visual scan/image of the medical report.
    Automatically renders first page of PDF or generates clinical document sheet.
    """
    doc = await db.get_document(id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document '{id}' not found")
    img_path = get_or_create_document_preview(doc)
    if not img_path.exists():
        raise HTTPException(status_code=500, detail="Preview image generation failed")
    return FileResponse(str(img_path), media_type="image/png")


@router.delete("/documents/{id}")
async def delete_document_record(id: str):
    """
    DELETE /documents/{id}: Deletes document record from database.
    """
    success = await db.delete_document(id)
    if not success:
        raise HTTPException(status_code=404, detail=f"Document '{id}' not found")
    return {"status": "success", "message": f"Document '{id}' deleted successfully"}


@router.get("/stats")
async def get_system_stats() -> Dict[str, Any]:
    """
    GET /stats: Returns dashboard telemetry: total documents,
    category distribution, needs verification count, total patients.
    """
    return await db.get_stats()


@router.get("/patients")
async def get_patients() -> List[Dict[str, Any]]:
    """
    GET /patients: Lists unique patients registered in the clinical repository.
    """
    return await db.list_patients()


# Realistic Clinical Sample Documents for Instant Testing
SAMPLE_DOCUMENTS = [
    {
        "filename": "CBC_Metabolic_Lab_Panel_PAT001.txt",
        "patient_id": "PAT-001",
        "patient_name": "Eleanor Vance",
        "patient_age": 58,
        "patient_gender": "F",
        "collection_date": "2026-03-12",
        "text": """ST. JUDE MEMORIAL HOSPITAL - CENTRAL PATHOLOGY LABORATORY
LABORATORY REPORT & CLINICAL BIOCHEMISTRY PANEL
Specimen: Whole Blood / Serum        Collection Date: 2026-03-12
Patient Name: Eleanor Vance          Patient ID: PAT-001
Age: 58   Gender: Female             Attending: Dr. Sarah Jenkins, MD

COMPLETE BLOOD COUNT (CBC) & METABOLIC PANEL:
Hemoglobin              10.8 g/dL          (12.0 - 15.5 g/dL)       LOW
RBC Count               3.8 10^6/uL        (4.0 - 5.2 10^6/uL)      LOW
WBC Count               8.4 10^3/uL        (4.0 - 11.0 10^3/uL)     NORMAL
Platelets               245 10^3/uL        (150 - 450 10^3/uL)      NORMAL
Fasting Blood Glucose   138 mg/dL          (70 - 100 mg/dL)         HIGH
HbA1c                   6.8 %              (4.0 - 5.7 %)            HIGH
Serum Creatinine        1.1 mg/dL          (0.6 - 1.2 mg/dL)        NORMAL
Blood Urea Nitrogen     18 mg/dL           (7 - 20 mg/dL)           NORMAL
Total Cholesterol       218 mg/dL          (125 - 200 mg/dL)        HIGH
Triglycerides           185 mg/dL          (50 - 150 mg/dL)         HIGH
HDL Cholesterol         42 mg/dL           (40 - 60 mg/dL)          NORMAL
LDL Cholesterol         139 mg/dL          (50 - 100 mg/dL)         HIGH
Potassium               4.2 mEq/L          (3.5 - 5.0 mEq/L)        NORMAL
Sodium                  141 mEq/L          (135 - 145 mEq/L)        NORMAL

Comments: Mild microcytic normochromic anemia. Elevated fasting glucose & glycated hemoglobin indicative of suboptimal glycemic control. Hyperlipidemia flagged.
Biochemist In-Charge: Dr. R. Gomez, PhD, DABCC"""
    },
    {
        "filename": "Prior_CBC_Lab_Panel_PAT001.txt",
        "patient_id": "PAT-001",
        "patient_name": "Eleanor Vance",
        "patient_age": 58,
        "patient_gender": "F",
        "collection_date": "2025-11-20",
        "text": """ST. JUDE MEMORIAL HOSPITAL - CENTRAL PATHOLOGY LABORATORY
LABORATORY REPORT & CLINICAL BIOCHEMISTRY PANEL
Specimen: Whole Blood / Serum        Collection Date: 2025-11-20
Patient Name: Eleanor Vance          Patient ID: PAT-001
Age: 58   Gender: Female             Attending: Dr. Sarah Jenkins, MD

HISTORICAL METABOLIC PROGRESSION:
Hemoglobin              11.2 g/dL          (12.0 - 15.5 g/dL)       LOW
Fasting Blood Glucose   154 mg/dL          (70 - 100 mg/dL)         HIGH
Serum Creatinine        1.2 mg/dL          (0.6 - 1.2 mg/dL)        NORMAL
Total Cholesterol       232 mg/dL          (125 - 200 mg/dL)        HIGH
Triglycerides           210 mg/dL          (50 - 150 mg/dL)         HIGH
Platelets               260 10^3/uL        (150 - 450 10^3/uL)      NORMAL"""
    },
    {
        "filename": "Chest_PA_Radiology_Report_PAT001.txt",
        "patient_id": "PAT-001",
        "patient_name": "Eleanor Vance",
        "patient_age": 58,
        "patient_gender": "F",
        "collection_date": "2026-03-14",
        "text": """DEPARTMENT OF RADIOLOGY & CLINICAL IMAGING
DIAGNOSTIC RADIOGRAPHY REPORT (CHEST PA VIEW)
Exam Date: 2026-03-14                Accession No: RAD-89412
Patient Name: Eleanor Vance          Patient ID: PAT-001
Referring Physician: Dr. Jenkins     Modality: Diagnostic X-Ray Chest PA View

CLINICAL INDICATION:
58-year-old female with persistent mild dyspnea on exertion and chronic dry cough. Evaluate for pulmonary consolidation or cardiomegaly.

COMPARISON:
No prior imaging available for direct comparison.

FINDINGS:
Lungs: Normal inflation bilaterally. No focal airspace consolidation, pneumothorax, or pleural effusion is identified. Bronchovascular markings appear within normal limits.
Cardiomediastinal Silhouette: Cardiothoracic ratio is normal (less than 0.50). Mediastinal contours and hila appear normal.
Thoracic Skeleton & Soft Tissues: Unremarkable osseous structures of the thorax. Diaphragmatic domes are smooth and clear with sharp costophrenic angles.

IMPRESSION:
No acute cardiopulmonary disease. Clear lung fields without signs of pneumonia, effusion, or active congestive failure. Routine follow-up.
Reporting Radiologist: Dr. Marcus Sterling, MD, FACR"""
    },
    {
        "filename": "Endocrinology_Cardio_Prescription_PAT001.txt",
        "patient_id": "PAT-001",
        "patient_name": "Eleanor Vance",
        "patient_age": 58,
        "patient_gender": "F",
        "collection_date": "2026-03-15",
        "text": """METROPOLITAN CARDIOMETABOLIC CLINIC
OUTPATIENT PRESCRIPTION & PHARMACOTHERAPY ORDER
Date: 2026-03-15                     Rx Order #: RX-55214
Patient Name: Eleanor Vance          Patient ID: PAT-001
Physician: Dr. Sarah Jenkins, MD, FACP (Reg # MED-88492)
Reported Symptoms: Fatigue, mild exertional dyspnea, elevated home blood sugars, dyspepsia.

Rx Prescribed Medications:
1. Tab Metformin 500 mg - 1-0-1 (Twice daily) for 30 days. Take with meals.
2. Tab Atorvastatin 20 mg - 0-0-1 (Once daily at bedtime) for 30 days.
3. Tab Lisinopril 10 mg - 1-0-0 (Once daily morning) for 30 days. Monitor blood pressure.
4. Tab Pantoprazole 40 mg - 1-0-0 (Once daily morning) for 14 days before breakfast.
5. Tab Paracetamol 650 mg - PRN (As needed for headache or fever), max 3 tabs/day.

Clinical Notes: Maintain low-glycemic, Mediterranean-style diet. Daily home glucose logging before breakfast.
Doctor Signature: Dr. Sarah Jenkins [Digital Verified]"""
    },
    {
        "filename": "Surgical_Discharge_Summary_PAT002.txt",
        "patient_id": "PAT-002",
        "patient_name": "Marcus Brody",
        "patient_age": 42,
        "patient_gender": "M",
        "collection_date": "2026-03-10",
        "text": """ST. JUDE MEMORIAL HOSPITAL - DEPARTMENT OF GENERAL SURGERY
INPATIENT DISCHARGE SUMMARY
Patient Name: Marcus Brody           Patient ID: PAT-002
Date of Admission: 2026-03-05        Date of Discharge: 2026-03-10
Attending Surgeon: Dr. Robert Chen, FACS

PRIMARY DIAGNOSIS:
Acute calculous cholecystitis with localized pericholecystic fluid.

SECONDARY DIAGNOSES:
Essential hypertension, controlled.

PROCEDURE PERFORMED:
Laparoscopic Cholecystectomy (performed 2026-03-06 under general anesthesia).

HOSPITAL COURSE:
42-year-old male admitted with 24-hour history of acute right upper quadrant pain, Murphy's sign positive, and leukocytosis. Preoperative ultrasound confirmed distended gallbladder with multiple gallstones. Successful uncomplicated laparoscopic cholecystectomy was performed on hospital day 2. Post-operative recovery was smooth. Bowel function resumed on POD 1. Diet advanced from clear liquids to regular diet without nausea or abdominal pain. Vital signs stable and patient afebrile for 48 hours prior to discharge.

DISCHARGE CONDITION:
Stable, ambulating independently, surgical trocar port sites healing cleanly with intact steri-strips.

DISCHARGE MEDICATIONS:
- Tab Amoxicillin 500 mg every 8 hours for 5 days.
- Tab Paracetamol 650 mg PRN for mild surgical site discomfort.
- Tab Pantoprazole 40 mg once daily for 7 days.

FOLLOW-UP INSTRUCTIONS:
Return to surgical outpatient clinic in 10 days for wound check. Avoid lifting heavy objects (>10 lbs) for 3 weeks."""
    }
]


@router.post("/samples/load")
async def load_sample_documents():
    """
    POST /samples/load: Seeds realistic clinical documents (Lab reports,
    Chest X-Ray radiology, prescription, discharge summary) to demonstrate
    the full classification, deterministic parsing, and FLAN-T5 summarization pipeline.
    """
    loaded_docs = []

    for sample in SAMPLE_DOCUMENTS:
        doc_id = str(uuid.uuid4())
        raw_text = sample["text"]

        # Run classification
        classification = clinical_classifier.classify_text(raw_text)
        cat = classification.predicted_category

        # Parse based on category
        parsed_data = {}
        if cat == DocumentCategory.LABORATORY:
            parsed_data = extract_laboratory_data(raw_text).model_dump()
            parsed_data["collection_date"] = sample["collection_date"]
        elif cat == DocumentCategory.PRESCRIPTION:
            parsed_data = extract_prescription_data(raw_text).model_dump()
        elif cat == DocumentCategory.RADIOLOGY:
            parsed_data = extract_radiology_data(raw_text).model_dump()
        elif cat == DocumentCategory.DISCHARGE_SUMMARY:
            parsed_data = extract_discharge_data(raw_text).model_dump()

        # Guardrails check
        v_status, v_reason = evaluate_guardrails(
            category=cat.value,
            confidence_score=classification.confidence_score,
            parsed_data=parsed_data,
            raw_text=raw_text
        )

        # FLAN-T5 Clinical Summary
        summary = clinical_summarizer.generate_summary(
            document_id=doc_id,
            category=cat.value,
            text=raw_text,
            parsed_data=parsed_data
        )

        doc_dict = {
            "id": doc_id,
            "patient_id": sample["patient_id"],
            "patient_name": sample["patient_name"],
            "patient_age": sample["patient_age"],
            "patient_gender": sample["patient_gender"],
            "filename": sample["filename"],
            "file_type": ".txt",
            "file_size_bytes": len(raw_text.encode("utf-8")),
            "upload_timestamp": f"{sample['collection_date']}T10:00:00",
            "extraction_source": ExtractionSource.PYMUPDF.value,
            "raw_text": raw_text,
            "classification": classification.model_dump(),
            "verification_status": v_status.value,
            "verification_reason": v_reason,
            "parsed_data": parsed_data,
            "summary": summary.model_dump()
        }

        await db.save_document(doc_dict)
        loaded_docs.append(doc_dict)

    return {
        "status": "success",
        "message": f"Successfully loaded {len(loaded_docs)} clinical sample documents into HospitalDocAI.",
        "loaded_count": len(loaded_docs)
    }
