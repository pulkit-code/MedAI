from fastapi import APIRouter, HTTPException
from app.database.mongodb import db
from app.services.parser import extract_prescription_data
from app.database.models import PrescriptionRecord

router = APIRouter(prefix="", tags=["Prescription Analysis"])

@router.get("/prescription/{id}", response_model=PrescriptionRecord)
async def get_prescription_analysis(id: str):
    """
    GET /prescription/{id}: Extracts medicine name, dosage, frequency, and duration.
    Evaluates patient symptoms to generate AI-assisted clinical indications
    accompanied by mandatory clinical safety disclaimers.
    """
    doc = await db.get_document(id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document with ID '{id}' not found")

    raw_text = doc.get("raw_text", "")
    if not raw_text:
        raise HTTPException(status_code=400, detail="Document contains no extracted text to analyze")

    parsed = doc.get("parsed_data", {})
    if parsed and "medications" in parsed and len(parsed["medications"]) > 0:
        return PrescriptionRecord(**parsed)

    prescription_rec = extract_prescription_data(raw_text)

    # Persist updated parsed structure into database
    await db.update_document(id, {"parsed_data": prescription_rec.model_dump()})

    return prescription_rec
