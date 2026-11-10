from fastapi import APIRouter, HTTPException
from app.services.classifier import clinical_classifier
from app.database.models import ClassifyRequest, ClassificationResult
from app.database.mongodb import db

router = APIRouter(prefix="", tags=["Classification"])

@router.post("/classify", response_model=ClassificationResult)
async def classify_document_text(req: ClassifyRequest):
    """
    POST /classify: Passes extracted document text through the fine-tuned
    Bio_ClinicalBERT model architecture.
    Returns:
    - predicted_category: One of [Laboratory, Radiology, Prescription, Discharge Summary, Consultation, Other]
    - confidence_score: Softmax probability score (0.0 to 1.0)
    - all_probabilities: Distribution across all 6 classes
    - needs_verification: Boolean flag based on clinical threshold
    """
    if not req.text or len(req.text.strip()) == 0:
        raise HTTPException(status_code=400, detail="Text payload cannot be empty")

    classification = clinical_classifier.classify_text(req.text)

    # If document_id provided, update document record in DB
    if req.document_id:
        doc = await db.get_document(req.document_id)
        if doc:
            await db.update_document(req.document_id, {
                "classification": classification.model_dump(),
                "verification_status": "Needs Verification" if classification.needs_verification else "Verified",
                "verification_reason": classification.verification_reason
            })

    return classification
