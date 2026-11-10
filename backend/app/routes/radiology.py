from fastapi import APIRouter, HTTPException
from app.database.mongodb import db
from app.services.parser import extract_radiology_data
from app.database.models import RadiologyRecord

router = APIRouter(prefix="", tags=["Radiology Analysis"])

@router.get("/radiology/{id}", response_model=RadiologyRecord)
async def get_radiology_analysis(id: str):
    """
    GET /radiology/{id}: Extracts clinical examination modality, anatomical site,
    structured diagnostic findings, and radiologist impression.
    """
    doc = await db.get_document(id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document with ID '{id}' not found")

    raw_text = doc.get("raw_text", "")
    if not raw_text:
        raise HTTPException(status_code=400, detail="Document contains no extracted text to analyze")

    parsed = doc.get("parsed_data", {})
    if parsed and "impression" in parsed and (parsed.get("findings") or parsed.get("impression")):
        return RadiologyRecord(**parsed)

    radiology_rec = extract_radiology_data(raw_text)

    # Persist updated parsed structure into database
    await db.update_document(id, {"parsed_data": radiology_rec.model_dump()})

    return radiology_rec
