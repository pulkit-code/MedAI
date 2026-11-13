from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Union
from enum import Enum
from datetime import datetime

class DocumentCategory(str, Enum):
    LABORATORY = "Laboratory"
    RADIOLOGY = "Radiology"
    PRESCRIPTION = "Prescription"
    DISCHARGE_SUMMARY = "Discharge Summary"
    CONSULTATION = "Consultation"
    OTHER = "Other"

class VerificationStatus(str, Enum):
    VERIFIED = "Verified"
    NEEDS_VERIFICATION = "Needs Verification"
    PENDING_REVIEW = "Pending Review"

class ExtractionSource(str, Enum):
    PYMUPDF = "PyMuPDF (Native Layer)"
    TESSERACT_OCR = "Tesseract OCR"
    TROCR = "TrOCR (Handwritten)"
    HYBRID = "Hybrid Multi-Engine"

class ValueStatus(str, Enum):
    LOW = "Low"
    NORMAL = "Normal"
    HIGH = "High"
    CRITICAL = "Critical"
    UNKNOWN = "Unknown"

# ---- Laboratory Models ----
class LabParameter(BaseModel):
    test_name: str
    value: Union[float, str]
    unit: str = ""
    reference_range: str = ""
    reference_min: Optional[float] = None
    reference_max: Optional[float] = None
    status: ValueStatus = ValueStatus.NORMAL
    interpretation: str = "Within normal physiological range"

class LaboratoryRecord(BaseModel):
    patient_name: Optional[str] = "Unknown"
    patient_id: Optional[str] = "P-1001"
    collection_date: Optional[str] = None
    specimen: Optional[str] = "Blood/Serum"
    parameters: List[LabParameter] = []
    abnormal_count: int = 0
    clinical_notes: Optional[str] = None

# ---- Prescription Models ----
class MedicationItem(BaseModel):
    drug_name: str
    dosage: str = ""
    frequency: str = ""     # e.g., "Twice daily", "1-0-1", "OD", "TDS"
    duration: str = ""      # e.g., "7 days", "1 month"
    route: str = "Oral"     # e.g., "Oral", "Intravenous", "Topical"
    instructions: str = "Take with or after food"
    possible_indication: Optional[str] = None

class PrescriptionRecord(BaseModel):
    doctor_name: Optional[str] = "Dr. Attending Physician"
    clinic_or_hospital: Optional[str] = "General Medical Center"
    prescription_date: Optional[str] = None
    patient_name: Optional[str] = "Unknown"
    patient_id: Optional[str] = "P-1001"
    symptoms: List[str] = []
    medications: List[MedicationItem] = []
    clinical_indication_summary: str = ""
    safety_disclaimer: str = (
        "AI-Assisted Indication: This automated analysis is generated for clinical decision support "
        "and triage. It does not substitute licensed medical diagnosis. Always cross-examine contraindications."
    )

# ---- Radiology Models ----
class RadiologyRecord(BaseModel):
    modality: str = "X-Ray"  # "Chest X-Ray", "MRI Brain", "CT Abdomen", "Ultrasound"
    body_part: str = "Thorax / Chest"
    clinical_indication: Optional[str] = None
    examination_date: Optional[str] = None
    findings: List[str] = []
    impression: str = ""
    urgency_tier: str = "Routine"  # "Routine", "Urgent", "Emergency"

# ---- Discharge Summary Models ----
class DischargeSummaryRecord(BaseModel):
    admission_date: Optional[str] = None
    discharge_date: Optional[str] = None
    primary_diagnosis: str = ""
    secondary_diagnoses: List[str] = []
    hospital_course: str = ""
    discharge_condition: str = "Stable"
    discharge_medications: List[str] = []
    follow_up_instructions: str = ""

# ---- Consultation Models ----
class ConsultationRecord(BaseModel):
    specialty: str = "Internal Medicine"
    consultant_name: Optional[str] = None
    chief_complaint: str = ""
    history_of_illness: str = ""
    physical_examination: str = ""
    assessment_and_plan: str = ""

# ---- Classification Models ----
class ClassificationResult(BaseModel):
    predicted_category: DocumentCategory
    confidence_score: float
    all_probabilities: Dict[str, float] = {}
    model_architecture: str = "Bio_ClinicalBERT fine-tuned"
    needs_verification: bool = False
    verification_reason: Optional[str] = None
    sub_type: Optional[str] = "Clinical Report"
    thumbnail_tag: Optional[str] = "DOC"

# ---- Summarization Models ----
class ClinicalSummary(BaseModel):
    document_id: str
    category: str
    concise_summary: str
    soap_subjective: Optional[str] = None
    soap_objective: Optional[str] = None
    soap_assessment: Optional[str] = None
    soap_plan: Optional[str] = None
    key_findings: List[str] = []
    generated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    model_used: str = "FLAN-T5 (Clinical instruction fine-tuned)"

# ---- Complete Document Record ----
class HospitalDocument(BaseModel):
    id: str
    patient_id: str = "PAT-001"  # Foreign Key reference to PatientProfile.patient_id
    patient_name: str = "John Doe"
    patient_age: Optional[int] = 45
    patient_gender: Optional[str] = "M"
    filename: str
    file_type: str
    file_size_bytes: int
    folder_path: Optional[str] = None  # e.g., "uploads/PAT-001/Laboratory/filename.pdf"
    upload_timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    extraction_source: ExtractionSource = ExtractionSource.PYMUPDF
    raw_text: str = ""
    classification: Optional[ClassificationResult] = None
    verification_status: VerificationStatus = VerificationStatus.VERIFIED
    verification_reason: Optional[str] = None
    parsed_data: Optional[Dict[str, Any]] = None
    summary: Optional[ClinicalSummary] = None
    sub_type: Optional[str] = None
    thumbnail_tag: Optional[str] = None

# ---- User & Auth Models ----
class UserRole(str, Enum):
    ADMIN = "admin"
    DOCTOR = "doctor"

class UserProfile(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    role: UserRole
    department: str = "General Medicine"
    license_id: Optional[str] = "DOC-2026-001"
    phone: Optional[str] = ""
    status: str = "Active"

class DoctorCreateRequest(BaseModel):
    full_name: str
    username: str
    password: str
    department: str = "Internal Medicine"
    license_id: Optional[str] = None
    email: Optional[str] = ""
    phone: Optional[str] = ""
    qualification: Optional[str] = "MD / MBBS"

class LoginRequest(BaseModel):
    username_or_email: str
    password: str
    role: Optional[UserRole] = None

class LoginResponse(BaseModel):
    token: str
    user: UserProfile
    message: str = "Authentication successful"

# ---- Patient Management Models ----
class PatientProfile(BaseModel):
    patient_id: str  # Primary key referenced as foreign key in documents
    full_name: str
    age: int
    gender: str = "Other"
    blood_group: Optional[str] = "O+"
    phone: Optional[str] = "+1 (555) 234-5678"
    email: Optional[str] = ""
    address: Optional[str] = "Metropolitan Area"
    allergies: List[str] = []
    chronic_conditions: List[str] = []
    emergency_contact: Optional[str] = "Next of Kin: (555) 987-6543"
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    created_by: str = "admin"
    doctor_notes: Optional[str] = None

class PatientCreateRequest(BaseModel):
    patient_id: Optional[str] = None  # Auto-generated if omitted
    full_name: str
    age: int
    gender: str = "M"
    blood_group: Optional[str] = "O+"
    phone: Optional[str] = ""
    email: Optional[str] = ""
    address: Optional[str] = ""
    allergies: Optional[List[str]] = []
    chronic_conditions: Optional[List[str]] = []
    emergency_contact: Optional[str] = ""
    initial_clinical_notes: Optional[str] = ""

class DoctorNotesUpdateRequest(BaseModel):
    doctor_notes: str
    doctor_name: Optional[str] = "Dr. Attending"

# ---- Request / Response schemas ----
class ClassifyRequest(BaseModel):
    text: str
    document_id: Optional[str] = None

class SummarizeRequest(BaseModel):
    document_id: str
    category: Optional[str] = None
    text: Optional[str] = None

class VerificationResolveRequest(BaseModel):
    document_id: str
    corrected_category: DocumentCategory
    notes: Optional[str] = None
    override_fields: Optional[Dict[str, Any]] = None

# ---- Hospital Management System (HMS) Models ----
class BedStatus(str, Enum):
    AVAILABLE = "Available"
    OCCUPIED = "Occupied"
    CLEANING = "Cleaning"
    MAINTENANCE = "Maintenance"

class WardType(str, Enum):
    ICU = "Intensive Care Unit (ICU)"
    EMERGENCY = "Emergency & Triage"
    GENERAL_MALE = "General Medicine (Male)"
    GENERAL_FEMALE = "General Medicine (Female)"
    SURGICAL = "Surgical Post-Op"
    ONCOLOGY = "Oncology & Chemotherapy"

class Bed(BaseModel):
    bed_number: str
    ward: str
    bed_type: str = "Standard Electric"
    status: BedStatus = BedStatus.AVAILABLE
    patient_id: Optional[str] = None
    patient_name: Optional[str] = None
    admitted_at: Optional[str] = None
    attending_doctor: Optional[str] = None
    notes: Optional[str] = None

class AdmitPatientRequest(BaseModel):
    bed_number: str
    patient_id: str
    attending_doctor: Optional[str] = "Dr. Sarah Jenkins"
    notes: Optional[str] = ""

class DischargePatientRequest(BaseModel):
    bed_number: str
    discharge_summary_notes: Optional[str] = ""

class AppointmentStatus(str, Enum):
    SCHEDULED = "Scheduled"
    IN_CONSULTATION = "In Consultation"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"

class Appointment(BaseModel):
    id: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    department: str
    appointment_time: str
    type: str = "Consultation"  # Consultation, Follow-up, Diagnostic Review, Emergency
    status: AppointmentStatus = AppointmentStatus.SCHEDULED
    symptoms: Optional[str] = None
    notes: Optional[str] = None

class AppointmentCreateRequest(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_time: str
    type: str = "Consultation"
    symptoms: Optional[str] = ""
    notes: Optional[str] = ""

class InvoiceItem(BaseModel):
    description: str
    quantity: int = 1
    unit_price: float
    total: float

class InvoiceStatus(str, Enum):
    PAID = "Paid"
    PENDING = "Pending"
    INSURANCE_CLAIMED = "Insurance Processing"

class Invoice(BaseModel):
    invoice_id: str
    patient_id: str
    patient_name: str
    date: str
    items: List[InvoiceItem]
    subtotal: float
    tax: float
    total_amount: float
    payment_status: InvoiceStatus = InvoiceStatus.PENDING
    payment_method: Optional[str] = "Cash / Card"

class InvoiceCreateRequest(BaseModel):
    patient_id: str
    items: List[InvoiceItem]
    tax_rate: float = 0.05
    payment_method: Optional[str] = "Cash / Insurance"
