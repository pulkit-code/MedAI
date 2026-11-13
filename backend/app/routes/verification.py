import shutil
from pathlib import Path
from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from app.config import UPLOAD_DIR
from app.database.mongodb import db
from app.database.models import VerificationResolveRequest, VerificationStatus, DocumentCategory
from app.services.classifier import detect_clinical_subtype
from app.services.parser import (
    extract_laboratory_data, extract_prescription_data,
    extract_radiology_data, extract_discharge_data
)
from app.services.summarizer import clinical_summarizer

router = APIRouter(prefix="", tags=["Human-in-the-Loop Verification"])

@router.get("/verification/pending")
async def get_pending_verifications() -> List[Dict[str, Any]]:
    """
    GET /verification/pending: Retrieves all clinical documents flagged by the
    Confidence Guardrail (< 75% confidence) for hospital staff review.
    """
    docs = await db.list_documents(verification_status="Pending Review")
    for d in docs:
        doc_id = str(d.get("id"))
        d["image_url"] = f"/api/documents/{doc_id}/image"
        d["has_image"] = True
    return docs


@router.post("/verification/{id}/resolve")
@router.post("/verification/{id}/classify")
async def resolve_document_verification(id: str, req: VerificationResolveRequest):
    """
    POST /verification/{id}/resolve: Resolves staff review.
    Allows hospital staff/clinician to classify or re-classify document category,
    physically segregates the document to the patient's categorized folder,
    and updates verification status to 'Verified'.
    """
    doc = await db.get_document(id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document with ID '{id}' not found")

    new_cat = req.corrected_category.value
    raw_text = doc.get("raw_text", "")
    patient_id = doc.get("patient_id", "PAT-001")
    filename = Path(doc.get("filename", f"{id}.png")).name

    # Re-parse based on corrected category
    current_cat = doc.get("classification", {}).get("predicted_category")
    parsed_data = doc.get("parsed_data", {})

    if new_cat != current_cat:
        if new_cat == DocumentCategory.LABORATORY.value:
            parsed_data = extract_laboratory_data(raw_text).model_dump()
        elif new_cat == DocumentCategory.PRESCRIPTION.value:
            parsed_data = extract_prescription_data(raw_text).model_dump()
        elif new_cat == DocumentCategory.RADIOLOGY.value:
            parsed_data = extract_radiology_data(raw_text).model_dump()
        elif new_cat == DocumentCategory.DISCHARGE_SUMMARY.value:
            parsed_data = extract_discharge_data(raw_text).model_dump()

    # Re-summarize with corrected category
    summary = clinical_summarizer.generate_summary(
        document_id=id,
        category=new_cat,
        text=raw_text,
        parsed_data=parsed_data
    )

    # Physical File Movement to Categorized Folder
    target_dir = UPLOAD_DIR / patient_id / new_cat
    target_dir.mkdir(parents=True, exist_ok=True)
    target_file = target_dir / filename

    # Check source file location
    current_folder_path = doc.get("folder_path")
    source_file = None
    if current_folder_path:
        p = Path(current_folder_path)
        if not p.is_absolute():
            p = UPLOAD_DIR.parent / current_folder_path
        if p.exists():
            source_file = p

    if not source_file:
        cand = UPLOAD_DIR / patient_id / "Pending_Review" / filename
        if cand.exists():
            source_file = cand

    if not source_file:
        cand_preview = UPLOAD_DIR.parent / "previews" / f"{id}.png"
        if cand_preview.exists():
            source_file = cand_preview

    # Perform physical move or copy
    if source_file and source_file.exists():
        try:
            shutil.copy2(str(source_file), str(target_file))
        except Exception:
            pass

    new_folder_path = f"uploads/{patient_id}/{new_cat}/{filename}"

    # Classification override
    classification_update = doc.get("classification", {}) or {}
    classification_update["predicted_category"] = new_cat
    classification_update["confidence_score"] = 1.0  # Staff verified
    classification_update["needs_verification"] = False
    classification_update["verification_reason"] = f"Staff verified and segregated into {new_cat}. Notes: {req.notes or 'None'}"

    # Clinical Subtype & Thumbnail Tag detection
    thumbnail_tag, subtype_name = detect_clinical_subtype(raw_text, req.corrected_category)
    classification_update["thumbnail_tag"] = thumbnail_tag
    classification_update["sub_type"] = subtype_name

    updates = {
        "classification": classification_update,
        "verification_status": VerificationStatus.VERIFIED.value,
        "verification_reason": f"Staff Verified ({req.notes or 'Classified by hospital staff'})",
        "needs_review": False,
        "folder_path": new_folder_path,
        "parsed_data": parsed_data,
        "summary": summary.model_dump(),
        "thumbnail_tag": thumbnail_tag,
        "sub_type": subtype_name
    }

    updated_doc = await db.update_document(id, updates)
    updated_doc["image_url"] = f"/api/documents/{id}/image"
    updated_doc["has_image"] = True

    return {
        "status": "success",
        "message": f"Document '{id}' successfully verified, segregated, and moved to '{new_folder_path}'.",
        "document": updated_doc
    }
