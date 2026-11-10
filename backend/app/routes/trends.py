from fastapi import APIRouter
from typing import Dict, Any
from app.services.trends import generate_patient_lab_trends

router = APIRouter(prefix="", tags=["Historical Trends"])

@router.get("/trends/{patient_id}")
async def get_patient_trends(patient_id: str) -> Dict[str, Any]:
    """
    GET /trends/{patient_id}: Queries historical laboratory records for a patient
    and compiles chronological metrics formatted for Recharts dynamic graphs.
    """
    return await generate_patient_lab_trends(patient_id)
