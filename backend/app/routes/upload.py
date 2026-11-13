import os
import shutil
import re
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional, List, Dict, Any
from datetime import datetime

from app.config import UPLOAD_DIR, PREVIEW_DIR, CONFIDENCE_THRESHOLD, PATIENT_STORAGE_QUOTA_BYTES
from app.services.ingestion import save_and_extract_document
from app.services.classifier import clinical_classifier
from app.services.parser import (
    extract_laboratory_data, extract_prescription_data,
    extract_radiology_data, extract_discharge_data
)
from app.services.summarizer import clinical_summarizer
from app.services.guardrails import evaluate_guardrails
from app.services.preview import get_or_create_document_preview
from app.database.mongodb import db
from app.database.models import HospitalDocument, DocumentCategory, VerificationStatus, ExtractionSource

router = APIRouter(prefix="", tags=["Ingestion & Upload"])

def sanitize_filename(name: str) -> str:
    return re.sub(r'[\\/*?:"<>| ]', '_', name)

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    preferred_engine: Optional[str] = Form("auto"),
    patient_id: Optional[str] = Form("PAT-001"),
    patient_name: Optional[str] = Form("John Doe"),
    patient_age: Optional[int] = Form(45),
    patient_gender: Optional[str] = Form("M"),
    auto_classify: Optional[bool] = Form(True),
    auto_parse: Optional[bool] = Form(True),
    auto_summarize: Optional[bool] = Form(True)
):
    """
    POST /upload: Ingests documents (PDFs, images), extracts individual pages/document scans,
    runs OCR and clinical classification.
    - Confidence >= 75%: Automatically classified and physically segregated to patient category folder.
    - Confidence < 75%: Flagged for staff review in the Document Segregation Review Hub.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty file uploaded")

    # Step 1: Save master uploaded file and extract pages & images
    extraction_res = await save_and_extract_document(
        file_bytes=file_bytes,
        original_filename=file.filename,
        preferred_engine=preferred_engine or "auto"
    )

    pages = extraction_res.get("pages", [])
    total_pages = len(pages)
    base_filename = Path(file.filename).stem
    file_suffix = Path(file.filename).suffix.lower()

    # Step 2: Determine Patient association
    # Check if first page heuristics contain patient details
    detected_heuristics = pages[0].get("patient_heuristics", {}) if pages else {}
    detected_name = detected_heuristics.get("patient_name")
    detected_age = detected_heuristics.get("patient_age")
    detected_gender = detected_heuristics.get("patient_gender")

    final_patient_id = patient_id or "PAT-001"
    resolved_patient_name = patient_name or "John Doe"

    # If the user kept default placeholder and OCR discovered a specific patient name, use detected info
    if resolved_patient_name in ["John Doe", "Unknown", "", None] and detected_name:
        resolved_patient_name = detected_name
        if detected_age:
            patient_age = detected_age
        if detected_gender:
            patient_gender = detected_gender

    # Check if patient exists or create new profile
    existing_patient = await db.get_patient(final_patient_id)
    if not existing_patient:
        await db.save_patient({
            "patient_id": final_patient_id,
            "full_name": resolved_patient_name,
            "name": resolved_patient_name,
            "age": patient_age or 45,
            "gender": patient_gender or "M",
            "blood_group": "O+",
            "admission_status": "Outpatient",
            "allergies": [],
            "chronic_conditions": [],
            "created_at": datetime.utcnow().isoformat(),
            "created_by": "hospital_admin"
        })
    else:
        if resolved_patient_name != "John Doe":
            resolved_patient_name = existing_patient.get("full_name") or existing_patient.get("name") or resolved_patient_name

    processed_documents: List[Dict[str, Any]] = []

    # Step 3: Process each page / grouped document image
    for idx, page in enumerate(pages):
        page_doc_id = page["page_id"]
        page_num = page.get("page_number", idx + 1)
        raw_text = page.get("raw_text", "")
        source = page.get("extraction_source", ExtractionSource.PYMUPDF)
        page_bytes = page.get("png_bytes")

        # Classification
        classification_res = None
        predicted_category = DocumentCategory.OTHER
        confidence = 0.5

        if auto_classify:
            classification_res = clinical_classifier.classify_text(raw_text)
            predicted_category = classification_res.predicted_category
            confidence = classification_res.confidence_score

        # 75% Confidence Threshold Gate (Human-in-the-Loop Guardrail)
        # If confidence >= 0.75 and no severe ambiguity: Auto-Segregated
        # If confidence < 0.75: Flagged for Staff Review
        is_high_confidence = (confidence >= 0.75) and (not classification_res.needs_verification)

        if is_high_confidence:
            v_status = VerificationStatus.VERIFIED
            v_reason = f"High confidence AI segregation ({confidence * 100:.1f}%)"
            needs_review = False
            folder_category = predicted_category.value
        else:
            v_status = VerificationStatus.PENDING_REVIEW
            v_reason = f"Confidence ({confidence * 100:.1f}%) below 75% threshold. Flagged for staff review."
            needs_review = True
            folder_category = "Pending_Review"

        # Step 4: Category-Specific Extraction & Analysis
        parsed_data = {}
        if auto_parse and classification_res:
            if predicted_category == DocumentCategory.LABORATORY:
                parsed_rec = extract_laboratory_data(raw_text)
                parsed_data = parsed_rec.model_dump()
            elif predicted_category == DocumentCategory.PRESCRIPTION:
                parsed_rec = extract_prescription_data(raw_text)
                parsed_data = parsed_rec.model_dump()
            elif predicted_category == DocumentCategory.RADIOLOGY:
                parsed_rec = extract_radiology_data(raw_text)
                parsed_data = parsed_rec.model_dump()
            elif predicted_category == DocumentCategory.DISCHARGE_SUMMARY:
                parsed_rec = extract_discharge_data(raw_text)
                parsed_data = parsed_rec.model_dump()

        # Step 5: Clinical Summarization (FLAN-T5)
        summary_res = None
        if auto_summarize and classification_res:
            summary_res = clinical_summarizer.generate_summary(
                document_id=page_doc_id,
                category=predicted_category.value,
                text=raw_text,
                parsed_data=parsed_data
            )

        # Step 6: Physical File Segregation on Disk
        # Destination: uploads/{final_patient_id}/{folder_category}/
        target_dir = UPLOAD_DIR / final_patient_id / folder_category
        target_dir.mkdir(parents=True, exist_ok=True)

        if total_pages > 1:
            page_filename = f"{sanitize_filename(base_filename)}_p{page_num}.png"
        else:
            page_filename = f"{sanitize_filename(file.filename)}"

        target_file_path = target_dir / page_filename

        # --- 2 GB Per-Patient Storage Quota Check ---
        additional_bytes = len(page_bytes) if page_bytes else extraction_res.get("file_size_bytes", 0)
        patient_dir = UPLOAD_DIR / final_patient_id
        used_bytes = sum(f.stat().st_size for f in patient_dir.rglob('*') if f.is_file()) if patient_dir.exists() else 0
        if used_bytes + additional_bytes > PATIENT_STORAGE_QUOTA_BYTES:
            used_gb = used_bytes / (1024 ** 3)
            raise HTTPException(
                status_code=413,
                detail=f"Storage quota exceeded for patient '{final_patient_id}'. "
                       f"Currently using {used_gb:.2f} GB of the 2 GB limit. "
                       f"Cannot store additional {additional_bytes / (1024**2):.1f} MB."
            )

        # Write or copy the page image / document to the physical categorized folder
        if page_bytes:
            with open(target_file_path, "wb") as pf:
                pf.write(page_bytes)
        elif Path(extraction_res["saved_path"]).exists():
            shutil.copy2(extraction_res["saved_path"], str(target_file_path))

        relative_folder_path = f"uploads/{final_patient_id}/{folder_category}/{page_filename}"

        # Step 7: Create and save HospitalDocument record
        display_name = f"{file.filename} (Page {page_num})" if total_pages > 1 else file.filename

        hospital_doc = HospitalDocument(
            id=page_doc_id,
            patient_id=final_patient_id,
            patient_name=resolved_patient_name,
            patient_age=patient_age or 45,
            patient_gender=patient_gender or "M",
            filename=display_name,
            file_type=".png" if total_pages > 1 else file_suffix,
            file_size_bytes=len(page_bytes) if page_bytes else extraction_res["file_size_bytes"],
            folder_path=relative_folder_path,
            extraction_source=source,
            raw_text=raw_text,
            classification=classification_res,
            verification_status=v_status,
            verification_reason=v_reason,
            parsed_data=parsed_data,
            summary=summary_res,
            sub_type=classification_res.sub_type if classification_res else None,
            thumbnail_tag=classification_res.thumbnail_tag if classification_res else None
        )

        doc_dict = hospital_doc.model_dump()
        doc_dict["image_url"] = f"/api/documents/{page_doc_id}/image"
        doc_dict["preview_path"] = page.get("preview_image_path")
        doc_dict["has_image"] = True
        doc_dict["page_number"] = page_num
        doc_dict["total_pages"] = total_pages
        doc_dict["needs_review"] = needs_review

        await db.save_document(doc_dict)
        processed_documents.append(doc_dict)

    # Return primary document or batch overview
    primary_doc = processed_documents[0] if processed_documents else None

    return {
        "status": "success",
        "message": f"Successfully processed {total_pages} page(s) from '{file.filename}'. "
                   f"{sum(1 for d in processed_documents if not d.get('needs_review'))} auto-segregated, "
                   f"{sum(1 for d in processed_documents if d.get('needs_review'))} flagged for staff review.",
        "document": primary_doc,
        "all_documents": processed_documents,
        "total_pages_processed": total_pages,
        "patient_id": final_patient_id,
        "patient_name": resolved_patient_name
    }
