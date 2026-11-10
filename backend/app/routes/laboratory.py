from fastapi import APIRouter, HTTPException
from app.database.mongodb import db
from app.services.parser import extract_laboratory_data
from app.database.models import LaboratoryRecord

router = APIRouter(prefix="", tags=["Laboratory Analysis"])

@router.get("/laboratory/{id}", response_model=LaboratoryRecord)
async def get_laboratory_analysis(id: str):
    """
    GET /laboratory/{id}: Extracts and parses structured laboratory parameters
    (test name, numerical value, unit, reference range).
    Invokes deterministic Python calculation to evaluate whether each value is
    'Low', 'Normal', 'High', or 'Critical' relative to biological boundaries.
    """
    doc = await db.get_document(id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Document with ID '{id}' not found")

    raw_text = doc.get("raw_text", "")
    if not raw_text:
        raise HTTPException(status_code=400, detail="Document contains no extracted text to analyze")

    # If parsed_data already exists and is for laboratory, return or re-parse
    parsed = doc.get("parsed_data", {})
    if parsed and "parameters" in parsed and len(parsed["parameters"]) > 0:
        return LaboratoryRecord(**parsed)

    # Deterministic extraction using regex and standard clinical tables
    lab_record = extract_laboratory_data(raw_text)

    # Persist updated parsed structure into database
    await db.update_document(id, {"parsed_data": lab_record.model_dump()})

    return lab_record
