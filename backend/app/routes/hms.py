from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from datetime import datetime

from app.database.mongodb import db
from app.database.models import (
    Bed, AdmitPatientRequest, DischargePatientRequest,
    Appointment, AppointmentCreateRequest,
    Invoice, InvoiceCreateRequest, InvoiceItem, InvoiceStatus
)

router = APIRouter(prefix="/hms", tags=["Hospital Management System (HMS)"])

@router.get("/overview")
async def get_hospital_overview() -> Dict[str, Any]:
    """
    GET /hms/overview: Aggregated real-time hospital management metrics.
    Returns bed occupancy, patient counts, active duty doctors, revenue, and queue depth.
    """
    return await db.get_hms_overview()


# ---- Bed & Ward Management ----
@router.get("/beds")
async def list_hospital_beds() -> List[Dict[str, Any]]:
    """
    GET /hms/beds: Returns all hospital beds categorized across ICU, ER, General & Oncology wards.
    """
    return await db.list_beds()


@router.post("/beds/admit")
async def admit_patient(req: AdmitPatientRequest):
    """
    POST /hms/beds/admit: Admits a patient into a specific ward bed,
    assigns the attending clinician, and updates patient admission record.
    """
    bed = await db.admit_patient_to_bed(
        bed_number=req.bed_number,
        patient_id=req.patient_id,
        attending_doctor=req.attending_doctor or "Dr. Sarah Jenkins",
        notes=req.notes or ""
    )
    if not bed:
        raise HTTPException(status_code=404, detail=f"Bed '{req.bed_number}' not found")
    return {"status": "success", "message": f"Patient admitted to {req.bed_number}", "bed": bed}


@router.post("/beds/discharge")
async def discharge_patient(req: DischargePatientRequest):
    """
    POST /hms/beds/discharge: Discharges a patient from a ward bed and initiates sanitization.
    """
    bed = await db.discharge_patient_from_bed(
        bed_number=req.bed_number,
        notes=req.discharge_summary_notes or ""
    )
    if not bed:
        raise HTTPException(status_code=404, detail=f"Bed '{req.bed_number}' not found")
    return {"status": "success", "message": f"Patient discharged from {req.bed_number}", "bed": bed}


# ---- Appointments & OPD Queue ----
@router.get("/appointments")
async def list_appointments(
    status: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    patient_id: Optional[str] = Query(None)
) -> List[Dict[str, Any]]:
    """
    GET /hms/appointments: Lists scheduled, in-consultation, and completed OPD consultations.
    """
    return await db.list_appointments(status=status, doctor_id=doctor_id, patient_id=patient_id)


@router.post("/appointments")
async def create_appointment(req: AppointmentCreateRequest):
    """
    POST /hms/appointments: Books a new clinical appointment for a registered patient.
    """
    patient = await db.get_patient(req.patient_id)
    patient_name = patient.get("full_name") or patient.get("name") if patient else "Registered Patient"

    doctor = await db.get_doctor(req.doctor_id)
    doctor_name = doctor.get("full_name") if doctor else "Attending Clinician"
    dept = doctor.get("department") if doctor else "General Medicine"

    apt_dict = {
        "patient_id": req.patient_id,
        "patient_name": patient_name,
        "doctor_id": req.doctor_id,
        "doctor_name": doctor_name,
        "department": dept,
        "appointment_time": req.appointment_time,
        "type": req.type,
        "status": "Scheduled",
        "symptoms": req.symptoms,
        "notes": req.notes
    }
    apt_id = await db.save_appointment(apt_dict)
    return {"status": "success", "message": "Appointment booked successfully", "appointment_id": apt_id, "appointment": apt_dict}


@router.patch("/appointments/{id}/status")
async def update_appointment_status(id: str, status: str = Query(...)):
    """
    PATCH /hms/appointments/{id}/status: Updates appointment state (Scheduled, In Consultation, Completed, Cancelled).
    """
    updated = await db.update_appointment_status(id, status)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Appointment '{id}' not found")
    return {"status": "success", "message": f"Appointment status updated to {status}", "appointment": updated}


# ---- Invoicing & Billing ----
@router.get("/invoices")
async def list_invoices(
    patient_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None)
) -> List[Dict[str, Any]]:
    """
    GET /hms/invoices: Lists patient bills, diagnostic charges, and payment statuses.
    """
    return await db.list_invoices(patient_id=patient_id, status=status)


@router.post("/invoices")
async def create_invoice(req: InvoiceCreateRequest):
    """
    POST /hms/invoices: Generates a new clinical invoice with line items (Labs, Radiology, Bed, Consultation).
    """
    patient = await db.get_patient(req.patient_id)
    patient_name = patient.get("full_name") or patient.get("name") if patient else "Patient"

    subtotal = sum([item.unit_price * item.quantity for item in req.items])
    tax = round(subtotal * req.tax_rate, 2)
    total_amount = round(subtotal + tax, 2)

    inv_dict = {
        "patient_id": req.patient_id,
        "patient_name": patient_name,
        "date": datetime.utcnow().strftime("%Y-%m-%d"),
        "items": [item.model_dump() for item in req.items],
        "subtotal": subtotal,
        "tax": tax,
        "total_amount": total_amount,
        "payment_status": "Pending",
        "payment_method": req.payment_method or "Cash / Card"
    }
    inv_id = await db.save_invoice(inv_dict)
    return {"status": "success", "message": "Invoice generated successfully", "invoice_id": inv_id, "invoice": inv_dict}


@router.patch("/invoices/{id}/pay")
async def pay_invoice(id: str, payment_method: Optional[str] = Query("Credit Card")):
    """
    PATCH /hms/invoices/{id}/pay: Records payment for a hospital invoice.
    """
    paid = await db.pay_invoice(id, payment_method or "Credit Card")
    if not paid:
        raise HTTPException(status_code=404, detail=f"Invoice '{id}' not found")
    return {"status": "success", "message": "Payment recorded successfully", "invoice": paid}
