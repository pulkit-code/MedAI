import json
import logging
from pathlib import Path
from typing import Dict, List, Optional, Any
from datetime import datetime

from app.config import MONGODB_URL, DATABASE_NAME

logger = logging.getLogger("hospital_doc_ai.db")

class LocalDocumentStore:
    """
    Resilient local persistent document store.
    Acts as a fully functional MongoDB fallback when mongod is not running.
    Persists data to JSON on disk so records survive server restarts.
    """
    def __init__(self, storage_path: Path):
        self.storage_path = storage_path
        self.storage_path.parent.mkdir(parents=True, exist_ok=True)
        self.documents: Dict[str, Dict[str, Any]] = {}
        self.patients: Dict[str, Dict[str, Any]] = {}
        self.doctors: Dict[str, Dict[str, Any]] = {}
        self.beds: Dict[str, Dict[str, Any]] = {}
        self.appointments: Dict[str, Dict[str, Any]] = {}
        self.invoices: Dict[str, Dict[str, Any]] = {}
        self._load()

    def _load(self):
        if self.storage_path.exists():
            try:
                with open(self.storage_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    self.documents = data.get("documents", {})
                    self.patients = data.get("patients", {})
                    self.doctors = data.get("doctors", {})
                    self.beds = data.get("beds", {})
                    self.appointments = data.get("appointments", {})
                    self.invoices = data.get("invoices", {})
            except Exception as e:
                logger.warning(f"Could not load local DB store: {e}")

        # Seed initial doctors if empty
        if not self.doctors:
            self.doctors = {
                "usr-doc-01": {
                    "id": "usr-doc-01",
                    "username": "doctor",
                    "password": "doctor123",
                    "full_name": "Dr. Sarah Jenkins, MD, FACP",
                    "role": "doctor",
                    "department": "Internal Medicine & Clinical Diagnostics",
                    "license_id": "MED-NY-89102",
                    "email": "doctor@hospital.com",
                    "phone": "+1 (555) 234-5678",
                    "qualification": "MD, FACP (Johns Hopkins)",
                    "created_at": datetime.utcnow().isoformat(),
                    "status": "Active"
                },
                "usr-doc-02": {
                    "id": "usr-doc-02",
                    "username": "dr.brody",
                    "password": "doctor123",
                    "full_name": "Dr. Marcus Brody, MD",
                    "role": "doctor",
                    "department": "Cardiovascular & Pulmonary Diagnostics",
                    "license_id": "CARD-CA-44211",
                    "email": "m.brody@hospital.com",
                    "phone": "+1 (555) 876-5432",
                    "qualification": "MD, FACC (Harvard Medical)",
                    "created_at": datetime.utcnow().isoformat(),
                    "status": "Active"
                },
                "usr-doc-03": {
                    "id": "usr-doc-03",
                    "username": "dr.sharma",
                    "password": "doctor123",
                    "full_name": "Dr. Ananya Sharma, MS, DNB",
                    "role": "doctor",
                    "department": "Clinical Oncology & Surgical Pathology",
                    "license_id": "ONCO-DL-98214",
                    "email": "a.sharma@hospital.com",
                    "phone": "+1 (555) 345-6789",
                    "qualification": "MS, DNB (Tata Memorial / AIIMS)",
                    "created_at": datetime.utcnow().isoformat(),
                    "status": "Active"
                }
            }

        # Seed initial hospital beds if empty
        if not self.beds:
            self.beds = {
                "ICU-01": {
                    "bed_number": "ICU-01",
                    "ward": "Intensive Care Unit (ICU)",
                    "bed_type": "Critical Care ICU Bed",
                    "status": "Occupied",
                    "patient_id": "PAT-001",
                    "patient_name": "Eleanor Vance",
                    "admitted_at": "2026-11-08T09:30:00",
                    "attending_doctor": "Dr. Sarah Jenkins",
                    "notes": "Cardiac monitoring; post-cardiac enzyme elevation"
                },
                "ICU-02": {
                    "bed_number": "ICU-02",
                    "ward": "Intensive Care Unit (ICU)",
                    "bed_type": "Critical Care ICU Bed",
                    "status": "Available",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Sterilized & prepped"
                },
                "ICU-03": {
                    "bed_number": "ICU-03",
                    "ward": "Intensive Care Unit (ICU)",
                    "bed_type": "Ventilator Equipped",
                    "status": "Occupied",
                    "patient_id": "PAT-002",
                    "patient_name": "Marcus Brody",
                    "admitted_at": "2026-11-09T04:15:00",
                    "attending_doctor": "Dr. Marcus Brody",
                    "notes": "Post-angioplasty telemetry observation"
                },
                "ICU-04": {
                    "bed_number": "ICU-04",
                    "ward": "Intensive Care Unit (ICU)",
                    "bed_type": "Isolation Unit",
                    "status": "Cleaning",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Terminal disinfectant protocol underway"
                },
                "ER-01": {
                    "bed_number": "ER-01",
                    "ward": "Emergency & Triage",
                    "bed_type": "Trauma Crash Bay",
                    "status": "Occupied",
                    "patient_id": "PAT-2026-0003",
                    "patient_name": "Noor Fatima",
                    "admitted_at": "2026-11-09T18:45:00",
                    "attending_doctor": "Dr. Ananya Sharma",
                    "notes": "Comprehensive Diagnostic Workup (Lab & PET-CT)"
                },
                "ER-02": {
                    "bed_number": "ER-02",
                    "ward": "Emergency & Triage",
                    "bed_type": "Trauma Stretcher",
                    "status": "Available",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Ready for emergency intake"
                },
                "GEN-101": {
                    "bed_number": "GEN-101",
                    "ward": "General Ward A",
                    "bed_type": "Standard Inpatient Bed",
                    "status": "Occupied",
                    "patient_id": "PAT-003",
                    "patient_name": "Sofia Rossi",
                    "admitted_at": "2026-11-07T14:20:00",
                    "attending_doctor": "Dr. Sarah Jenkins",
                    "notes": "Recovery post-bronchoscopy"
                },
                "GEN-102": {
                    "bed_number": "GEN-102",
                    "ward": "General Ward A",
                    "bed_type": "Standard Inpatient Bed",
                    "status": "Available",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Sanitized"
                },
                "GEN-103": {
                    "bed_number": "GEN-103",
                    "ward": "General Ward A",
                    "bed_type": "Standard Inpatient Bed",
                    "status": "Occupied",
                    "patient_id": "PAT-004",
                    "patient_name": "Liam Chen",
                    "admitted_at": "2026-11-08T11:00:00",
                    "attending_doctor": "Dr. Marcus Brody",
                    "notes": "Cardiac rehabilitation & medication titration"
                },
                "GEN-201": {
                    "bed_number": "GEN-201",
                    "ward": "General Ward B (Pediatrics)",
                    "bed_type": "Pediatric Crib / Bed",
                    "status": "Available",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Cleaned"
                },
                "SURG-301": {
                    "bed_number": "SURG-301",
                    "ward": "Surgical Post-Op",
                    "bed_type": "High Dependency Surgical",
                    "status": "Available",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Post-anesthesia recovery"
                },
                "ONC-401": {
                    "bed_number": "ONC-401",
                    "ward": "Oncology & Chemotherapy",
                    "bed_type": "Infusion Recliner / Bed",
                    "status": "Occupied",
                    "patient_id": "PAT-2026-0003",
                    "patient_name": "Noor Fatima",
                    "admitted_at": "2026-11-09T20:00:00",
                    "attending_doctor": "Dr. Ananya Sharma",
                    "notes": "Daycare PET-CT rest & oncology consult"
                }
            }

        # Seed initial appointments if empty
        if not self.appointments:
            self.appointments = {
                "apt-101": {
                    "id": "apt-101",
                    "patient_id": "PAT-001",
                    "patient_name": "Eleanor Vance",
                    "doctor_id": "usr-doc-01",
                    "doctor_name": "Dr. Sarah Jenkins",
                    "department": "Internal Medicine",
                    "appointment_time": "2026-11-10T10:00:00",
                    "type": "Follow-up",
                    "status": "In Consultation",
                    "symptoms": "Post-discharge lipid profile & hypertension review",
                    "notes": "Review recent Lab parameters"
                },
                "apt-102": {
                    "id": "apt-102",
                    "patient_id": "PAT-002",
                    "patient_name": "Marcus Brody",
                    "doctor_id": "usr-doc-02",
                    "doctor_name": "Dr. Marcus Brody",
                    "department": "Cardiology",
                    "appointment_time": "2026-11-10T11:30:00",
                    "type": "Diagnostic Review",
                    "status": "Scheduled",
                    "symptoms": "Chest tightness on moderate exertion",
                    "notes": "Cardiac ultrasound review"
                },
                "apt-103": {
                    "id": "apt-103",
                    "patient_id": "PAT-2026-0003",
                    "patient_name": "Noor Fatima",
                    "doctor_id": "usr-doc-03",
                    "doctor_name": "Dr. Ananya Sharma",
                    "department": "Oncology",
                    "appointment_time": "2026-11-10T14:00:00",
                    "type": "Consultation",
                    "status": "Scheduled",
                    "symptoms": "Review of Multi-Page PET-CT & Laboratory findings",
                    "notes": "MDT Tumor Board briefing"
                }
            }

        # Seed initial invoices if empty
        if not self.invoices:
            self.invoices = {
                "INV-2026-001": {
                    "invoice_id": "INV-2026-001",
                    "patient_id": "PAT-001",
                    "patient_name": "Eleanor Vance",
                    "date": "2026-11-09",
                    "items": [
                        {"description": "Comprehensive Metabolic Panel (CMP)", "quantity": 1, "unit_price": 180.0, "total": 180.0},
                        {"description": "Lipid Panel & Cardiac Biomarkers", "quantity": 1, "unit_price": 220.0, "total": 220.0},
                        {"description": "Internal Medicine Senior Consultation", "quantity": 1, "unit_price": 150.0, "total": 150.0}
                    ],
                    "subtotal": 550.0,
                    "tax": 27.5,
                    "total_amount": 577.5,
                    "payment_status": "Paid",
                    "payment_method": "Insurance (BlueCross)"
                },
                "INV-2026-002": {
                    "invoice_id": "INV-2026-002",
                    "patient_id": "PAT-2026-0003",
                    "patient_name": "Noor Fatima",
                    "date": "2026-11-09",
                    "items": [
                        {"description": "Whole-Body 18F-FDG PET-CT Diagnostic Scan", "quantity": 1, "unit_price": 1250.0, "total": 1250.0},
                        {"description": "Complete Hemogram & Biochemical Serology", "quantity": 1, "unit_price": 320.0, "total": 320.0},
                        {"description": "Oncology Daycare & Telemetry Bed (ONC-401)", "quantity": 1, "unit_price": 400.0, "total": 400.0}
                    ],
                    "subtotal": 1970.0,
                    "tax": 98.5,
                    "total_amount": 2068.5,
                    "payment_status": "Pending",
                    "payment_method": "Cash / Card"
                }
            }

    def _save(self):
        try:
            with open(self.storage_path, "w", encoding="utf-8") as f:
                json.dump({
                    "documents": self.documents,
                    "patients": self.patients,
                    "doctors": self.doctors,
                    "beds": self.beds,
                    "appointments": self.appointments,
                    "invoices": self.invoices
                }, f, indent=2)
        except Exception as e:
            logger.error(f"Error persisting local DB store: {e}")

    async def save_document(self, doc: Dict[str, Any]) -> str:
        doc_id = str(doc.get("id"))
        self.documents[doc_id] = doc
        patient_id = doc.get("patient_id")
        if patient_id and patient_id not in self.patients:
            self.patients[patient_id] = {
                "patient_id": patient_id,
                "full_name": doc.get("patient_name", "Unknown"),
                "name": doc.get("patient_name", "Unknown"),
                "age": doc.get("patient_age", 45),
                "gender": doc.get("patient_gender", "M"),
                "blood_group": "O+",
                "allergies": [],
                "chronic_conditions": [],
                "created_at": datetime.utcnow().isoformat(),
                "created_by": "system"
            }
        self._save()
        return doc_id

    async def generate_patient_id(self) -> str:
        year = datetime.utcnow().year
        existing_ids = [pid for pid in self.patients.keys() if pid.startswith(f"PAT-{year}-")]
        next_num = len(existing_ids) + 1
        new_id = f"PAT-{year}-{next_num:04d}"
        while new_id in self.patients:
            next_num += 1
            new_id = f"PAT-{year}-{next_num:04d}"
        return new_id

    async def save_patient(self, patient: Dict[str, Any]) -> str:
        pid = patient.get("patient_id")
        if not pid:
            pid = await self.generate_patient_id()
            patient["patient_id"] = pid
        if "full_name" in patient and "name" not in patient:
            patient["name"] = patient["full_name"]
        elif "name" in patient and "full_name" not in patient:
            patient["full_name"] = patient["name"]
        if "created_at" not in patient:
            patient["created_at"] = datetime.utcnow().isoformat()
        self.patients[pid] = patient
        self._save()
        return pid

    async def get_patient(self, patient_id: str) -> Optional[Dict[str, Any]]:
        p = self.patients.get(str(patient_id))
        if not p:
            for pat in self.patients.values():
                if pat.get("patient_id") == patient_id:
                    p = pat
                    break
        if p:
            p_copy = dict(p)
            if "name" in p_copy and "full_name" not in p_copy:
                p_copy["full_name"] = p_copy["name"]
            elif "full_name" in p_copy and "name" not in p_copy:
                p_copy["name"] = p_copy["full_name"]
            return p_copy
        return None

    async def update_patient(self, patient_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        patient_id = str(patient_id)
        if patient_id in self.patients:
            self.patients[patient_id].update(updates)
            self._save()
            return self.patients[patient_id]
        return None

    async def get_patient_with_folders(self, patient_id: str) -> Optional[Dict[str, Any]]:
        patient = await self.get_patient(patient_id)
        if not patient:
            return None
        patient_docs = [
            d for d in self.documents.values()
            if d.get("patient_id") == patient_id
        ]
        folders = {
            "Laboratory": [],
            "Radiology": [],
            "Prescription": [],
            "Discharge Summary": [],
            "Consultation": [],
            "Other": []
        }
        for doc in patient_docs:
            cat = doc.get("classification", {}).get("predicted_category", "Other")
            if cat not in folders:
                folders[cat] = []
            folders[cat].append(doc)
        return {
            "patient": patient,
            "total_documents": len(patient_docs),
            "folders": folders
        }

    async def get_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        return self.documents.get(str(doc_id))

    async def list_documents(
        self,
        category: Optional[str] = None,
        verification_status: Optional[str] = None,
        patient_id: Optional[str] = None,
        search: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        results = list(self.documents.values())
        if category:
            results = [r for r in results if r.get("classification", {}).get("predicted_category") == category]
        if verification_status:
            results = [r for r in results if r.get("verification_status") == verification_status]
        if patient_id:
            results = [r for r in results if r.get("patient_id") == patient_id]
        if search:
            s = search.lower()
            results = [
                r for r in results
                if s in r.get("patient_name", "").lower()
                or s in r.get("patient_id", "").lower()
                or s in r.get("filename", "").lower()
                or s in r.get("raw_text", "").lower()
            ]
        results.sort(key=lambda d: d.get("upload_timestamp", ""), reverse=True)
        return results

    async def update_document(self, doc_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        doc_id = str(doc_id)
        if doc_id in self.documents:
            self.documents[doc_id].update(updates)
            self._save()
            return self.documents[doc_id]
        return None

    async def delete_document(self, doc_id: str) -> bool:
        doc_id = str(doc_id)
        if doc_id in self.documents:
            del self.documents[doc_id]
            self._save()
            return True
        return False

    async def list_patients(self) -> List[Dict[str, Any]]:
        p_list = list(self.patients.values())
        for p in p_list:
            if "full_name" not in p and "name" in p:
                p["full_name"] = p["name"]
            elif "name" not in p and "full_name" in p:
                p["name"] = p["full_name"]
            p["document_count"] = len([d for d in self.documents.values() if d.get("patient_id") == p.get("patient_id")])
        return p_list

    async def list_doctors(self) -> List[Dict[str, Any]]:
        return list(self.doctors.values())

    async def save_doctor(self, doctor: Dict[str, Any]) -> str:
        doc_id = doctor.get("id") or f"usr-doc-{datetime.utcnow().strftime('%y%m%d%H%M%S')}"
        doctor["id"] = doc_id
        if "status" not in doctor:
            doctor["status"] = "Active"
        if "created_at" not in doctor:
            doctor["created_at"] = datetime.utcnow().isoformat()
        self.doctors[doc_id] = doctor
        self._save()
        return doc_id

    async def get_doctor_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        for doc in self.doctors.values():
            if doc.get("username") == username:
                return doc
        return None

    async def get_doctor(self, doc_id: str) -> Optional[Dict[str, Any]]:
        return self.doctors.get(str(doc_id))

    async def delete_doctor(self, doc_id: str) -> bool:
        doc_id = str(doc_id)
        if doc_id in self.doctors:
            del self.doctors[doc_id]
            self._save()
            return True
        return False

    # ---- HMS Bed Management ----
    async def list_beds(self) -> List[Dict[str, Any]]:
        return list(self.beds.values())

    async def admit_patient_to_bed(self, bed_number: str, patient_id: str, attending_doctor: str = "Dr. Sarah Jenkins", notes: str = "") -> Optional[Dict[str, Any]]:
        if bed_number in self.beds:
            patient = await self.get_patient(patient_id)
            patient_name = patient.get("full_name", "Patient") if patient else "Patient"
            self.beds[bed_number].update({
                "status": "Occupied",
                "patient_id": patient_id,
                "patient_name": patient_name,
                "admitted_at": datetime.utcnow().isoformat(),
                "attending_doctor": attending_doctor,
                "notes": notes
            })
            if patient_id in self.patients:
                self.patients[patient_id]["admission_status"] = "Admitted"
                self.patients[patient_id]["bed_number"] = bed_number
                self.patients[patient_id]["attending_doctor"] = attending_doctor
            self._save()
            return self.beds[bed_number]
        return None

    async def discharge_patient_from_bed(self, bed_number: str, notes: str = "") -> Optional[Dict[str, Any]]:
        if bed_number in self.beds:
            b = self.beds[bed_number]
            pid = b.get("patient_id")
            if pid and pid in self.patients:
                self.patients[pid]["admission_status"] = "Discharged / Outpatient"
                self.patients[pid]["bed_number"] = None
            b.update({
                "status": "Available",
                "patient_id": None,
                "patient_name": None,
                "admitted_at": None,
                "attending_doctor": None,
                "notes": notes or "Cleaned and available"
            })
            self._save()
            return b
        return None

    # ---- HMS Appointments ----
    async def list_appointments(self, status: Optional[str] = None, doctor_id: Optional[str] = None, patient_id: Optional[str] = None) -> List[Dict[str, Any]]:
        apts = list(self.appointments.values())
        if status:
            apts = [a for a in apts if a.get("status") == status]
        if doctor_id:
            apts = [a for a in apts if a.get("doctor_id") == doctor_id]
        if patient_id:
            apts = [a for a in apts if a.get("patient_id") == patient_id]
        apts.sort(key=lambda a: a.get("appointment_time", ""), reverse=False)
        return apts

    async def save_appointment(self, apt: Dict[str, Any]) -> str:
        apt_id = apt.get("id") or f"apt-{datetime.utcnow().strftime('%y%m%d%H%M%S')}"
        apt["id"] = apt_id
        if "status" not in apt:
            apt["status"] = "Scheduled"
        self.appointments[apt_id] = apt
        self._save()
        return apt_id

    async def update_appointment_status(self, apt_id: str, status: str) -> Optional[Dict[str, Any]]:
        if apt_id in self.appointments:
            self.appointments[apt_id]["status"] = status
            self._save()
            return self.appointments[apt_id]
        return None

    # ---- HMS Invoices & Billing ----
    async def list_invoices(self, patient_id: Optional[str] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
        invs = list(self.invoices.values())
        if patient_id:
            invs = [i for i in invs if i.get("patient_id") == patient_id]
        if status:
            invs = [i for i in invs if i.get("payment_status") == status]
        invs.sort(key=lambda i: i.get("date", ""), reverse=True)
        return invs

    async def save_invoice(self, inv: Dict[str, Any]) -> str:
        inv_id = inv.get("invoice_id") or f"INV-{datetime.utcnow().strftime('%Y%m%d-%H%M')}"
        inv["invoice_id"] = inv_id
        if "payment_status" not in inv:
            inv["payment_status"] = "Pending"
        if "date" not in inv:
            inv["date"] = datetime.utcnow().strftime("%Y-%m-%d")
        self.invoices[inv_id] = inv
        self._save()
        return inv_id

    async def pay_invoice(self, invoice_id: str, payment_method: str = "Cash / Card") -> Optional[Dict[str, Any]]:
        if invoice_id in self.invoices:
            self.invoices[invoice_id]["payment_status"] = "Paid"
            self.invoices[invoice_id]["payment_method"] = payment_method
            self._save()
            return self.invoices[invoice_id]
        return None

    # ---- HMS Overview Dashboard ----
    async def get_hms_overview(self) -> Dict[str, Any]:
        total_beds = len(self.beds)
        occupied_beds = len([b for b in self.beds.values() if b.get("status") == "Occupied"])
        bed_occupancy_rate = round((occupied_beds / total_beds * 100), 1) if total_beds > 0 else 0.0

        total_patients = len(self.patients)
        admitted_patients = len([p for p in self.patients.values() if p.get("admission_status") == "Admitted"])
        opd_patients = total_patients - admitted_patients

        active_doctors = len([d for d in self.doctors.values() if d.get("status") == "Active"])
        
        pending_review_docs = len([
            d for d in self.documents.values()
            if d.get("verification_status") in ["Needs Verification", "Pending Review"]
            or d.get("classification", {}).get("needs_verification", False) is True
        ])

        total_revenue = sum([i.get("total_amount", 0.0) for i in self.invoices.values() if i.get("payment_status") == "Paid"])
        pending_revenue = sum([i.get("total_amount", 0.0) for i in self.invoices.values() if i.get("payment_status") != "Paid"])

        return {
            "total_patients": total_patients,
            "admitted_patients": admitted_patients,
            "opd_patients": opd_patients,
            "total_beds": total_beds,
            "occupied_beds": occupied_beds,
            "available_beds": total_beds - occupied_beds,
            "bed_occupancy_rate": bed_occupancy_rate,
            "active_doctors": active_doctors,
            "total_appointments": len(self.appointments),
            "pending_review_documents": pending_review_docs,
            "total_classified_documents": len(self.documents),
            "total_revenue": total_revenue,
            "pending_revenue": pending_revenue
        }

    async def get_patient_lab_history(self, patient_id: str) -> List[Dict[str, Any]]:
        docs = [
            d for d in self.documents.values()
            if d.get("patient_id") == patient_id and d.get("classification", {}).get("predicted_category") == "Laboratory"
        ]
        docs.sort(key=lambda d: d.get("upload_timestamp", ""), reverse=False)
        return docs

    async def get_stats(self) -> Dict[str, Any]:
        total = len(self.documents)
        cat_counts = {}
        needs_verification = 0
        for d in self.documents.values():
            cat = d.get("classification", {}).get("predicted_category", "Other")
            cat_counts[cat] = cat_counts.get(cat, 0) + 1
            if d.get("verification_status") in ["Needs Verification", "Pending Review"] or d.get("classification", {}).get("needs_verification"):
                needs_verification += 1

        return {
            "total_documents": total,
            "category_counts": cat_counts,
            "needs_verification": needs_verification,
            "total_patients": len(self.patients)
        }


class DatabaseManager:
    """
    Manages direct MongoDB operations as the primary database with transparent local fallback.
    """
    def __init__(self):
        self.is_connected_to_mongo = False
        self.motor_client = None
        self.mongo_db = None
        data_file = Path(__file__).resolve().parent.parent.parent / "data" / "db_store.json"
        self.local_store = LocalDocumentStore(data_file)

    async def connect(self):
        """
        Connects to live MongoDB and synchronizes existing records.
        """
        try:
            from motor.motor_asyncio import AsyncIOMotorClient
            client = AsyncIOMotorClient(MONGODB_URL, serverSelectionTimeoutMS=2000)
            await client.admin.command('ping')
            self.motor_client = client
            self.mongo_db = client[DATABASE_NAME]
            self.is_connected_to_mongo = True
            logger.info(f"Successfully connected to primary MongoDB database '{DATABASE_NAME}' at {MONGODB_URL}.")

            # Sync local records to MongoDB to ensure data integrity
            await self._sync_local_to_mongodb()

        except Exception as e:
            self.is_connected_to_mongo = False
            logger.warning(f"MongoDB not available at {MONGODB_URL} ({e}). Operating in local fallback store.")

    async def _sync_local_to_mongodb(self):
        """
        Bidirectional synchronization on boot: populates MongoDB collections from disk
        and ensures MongoDB records are mirrored to local store.
        """
        try:
            if not self.is_connected_to_mongo or self.mongo_db is None:
                return

            # Sync patients
            for pid, pat in self.local_store.patients.items():
                await self.mongo_db.patients.update_one({"patient_id": pid}, {"$set": pat}, upsert=True)
            # Sync documents
            for did, doc in self.local_store.documents.items():
                await self.mongo_db.documents.update_one({"id": did}, {"$set": doc}, upsert=True)
            # Sync doctors
            for doc_id, doc in self.local_store.doctors.items():
                await self.mongo_db.doctors.update_one({"id": doc_id}, {"$set": doc}, upsert=True)
            # Sync beds
            for b_num, bed in self.local_store.beds.items():
                await self.mongo_db.beds.update_one({"bed_number": b_num}, {"$set": bed}, upsert=True)
            # Sync appointments
            for apt_id, apt in self.local_store.appointments.items():
                await self.mongo_db.appointments.update_one({"id": apt_id}, {"$set": apt}, upsert=True)
            # Sync invoices
            for inv_id, inv in self.local_store.invoices.items():
                await self.mongo_db.invoices.update_one({"invoice_id": inv_id}, {"$set": inv}, upsert=True)

            logger.info("MongoDB collections synchronized successfully with repository records.")
        except Exception as e:
            logger.error(f"Error during MongoDB sync: {e}")

    async def disconnect(self):
        if self.motor_client:
            self.motor_client.close()
            self.is_connected_to_mongo = False

    # ---- Document Operations (Direct MongoDB) ----
    async def save_document(self, doc: Dict[str, Any]) -> str:
        doc_id = str(doc.get("id"))
        # Mirror to local store
        await self.local_store.save_document(doc)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.documents.update_one({"id": doc_id}, {"$set": doc}, upsert=True)
            # Ensure patient exists in mongo
            patient_id = doc.get("patient_id")
            if patient_id:
                p_exists = await self.mongo_db.patients.find_one({"patient_id": patient_id})
                if not p_exists and patient_id in self.local_store.patients:
                    await self.mongo_db.patients.update_one(
                        {"patient_id": patient_id},
                        {"$set": self.local_store.patients[patient_id]},
                        upsert=True
                    )
        return doc_id

    async def get_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            doc = await self.mongo_db.documents.find_one({"id": str(doc_id)}, {"_id": 0})
            if doc:
                return doc
        return await self.local_store.get_document(doc_id)

    async def list_documents(
        self,
        category: Optional[str] = None,
        verification_status: Optional[str] = None,
        patient_id: Optional[str] = None,
        search: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            query = {}
            if category:
                query["classification.predicted_category"] = category
            if verification_status:
                query["verification_status"] = verification_status
            if patient_id:
                query["patient_id"] = patient_id
            if search:
                query["$or"] = [
                    {"patient_name": {"$regex": search, "$options": "i"}},
                    {"patient_id": {"$regex": search, "$options": "i"}},
                    {"filename": {"$regex": search, "$options": "i"}},
                    {"raw_text": {"$regex": search, "$options": "i"}}
                ]
            cursor = self.mongo_db.documents.find(query, {"_id": 0}).sort("upload_timestamp", -1)
            docs = await cursor.to_list(length=2000)
            return docs

        return await self.local_store.list_documents(
            category=category,
            verification_status=verification_status,
            patient_id=patient_id,
            search=search
        )

    async def update_document(self, doc_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        await self.local_store.update_document(doc_id, updates)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.documents.update_one({"id": str(doc_id)}, {"$set": updates})
            return await self.mongo_db.documents.find_one({"id": str(doc_id)}, {"_id": 0})
        return await self.local_store.get_document(doc_id)

    async def delete_document(self, doc_id: str) -> bool:
        await self.local_store.delete_document(doc_id)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            res = await self.mongo_db.documents.delete_one({"id": str(doc_id)})
            return res.deleted_count > 0
        return True

    # ---- Patient Operations (Direct MongoDB) ----
    async def generate_patient_id(self) -> str:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            year = datetime.utcnow().year
            cursor = self.mongo_db.patients.find({"patient_id": {"$regex": f"^PAT-{year}-"}}, {"patient_id": 1})
            pids = [doc["patient_id"] for doc in await cursor.to_list(length=5000)]
            next_num = len(pids) + 1
            new_id = f"PAT-{year}-{next_num:04d}"
            while new_id in pids:
                next_num += 1
                new_id = f"PAT-{year}-{next_num:04d}"
            return new_id
        return await self.local_store.generate_patient_id()

    async def save_patient(self, patient: Dict[str, Any]) -> str:
        pid = patient.get("patient_id")
        if not pid:
            pid = await self.generate_patient_id()
            patient["patient_id"] = pid
        if "full_name" in patient and "name" not in patient:
            patient["name"] = patient["full_name"]
        elif "name" in patient and "full_name" not in patient:
            patient["full_name"] = patient["name"]
        if "created_at" not in patient:
            patient["created_at"] = datetime.utcnow().isoformat()

        await self.local_store.save_patient(patient)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.patients.update_one({"patient_id": pid}, {"$set": patient}, upsert=True)
        return pid

    async def get_patient(self, patient_id: str) -> Optional[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            p = await self.mongo_db.patients.find_one({"patient_id": str(patient_id)}, {"_id": 0})
            if p:
                if "name" in p and "full_name" not in p:
                    p["full_name"] = p["name"]
                elif "full_name" in p and "name" not in p:
                    p["name"] = p["full_name"]
                return p
        return await self.local_store.get_patient(patient_id)

    async def update_patient(self, patient_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        await self.local_store.update_patient(patient_id, updates)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.patients.update_one({"patient_id": str(patient_id)}, {"$set": updates})
            return await self.mongo_db.patients.find_one({"patient_id": str(patient_id)}, {"_id": 0})
        return await self.local_store.get_patient(patient_id)

    async def list_patients(self) -> List[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            cursor = self.mongo_db.patients.find({}, {"_id": 0})
            patients = await cursor.to_list(length=2000)
            for p in patients:
                if "full_name" not in p and "name" in p:
                    p["full_name"] = p["name"]
                elif "name" not in p and "full_name" in p:
                    p["name"] = p["full_name"]
                p["document_count"] = await self.mongo_db.documents.count_documents({"patient_id": p.get("patient_id")})
            return patients

        return await self.local_store.list_patients()

    async def get_patient_with_folders(self, patient_id: str) -> Optional[Dict[str, Any]]:
        patient = await self.get_patient(patient_id)
        if not patient:
            return None

        if self.is_connected_to_mongo and self.mongo_db is not None:
            cursor = self.mongo_db.documents.find({"patient_id": str(patient_id)}, {"_id": 0}).sort("upload_timestamp", -1)
            patient_docs = await cursor.to_list(length=1000)
        else:
            patient_docs = [
                d for d in self.local_store.documents.values()
                if d.get("patient_id") == patient_id
            ]

        folders = {
            "Laboratory": [],
            "Radiology": [],
            "Prescription": [],
            "Discharge Summary": [],
            "Consultation": [],
            "Other": []
        }
        for doc in patient_docs:
            cat = doc.get("classification", {}).get("predicted_category", "Other")
            if cat not in folders:
                folders[cat] = []
            folders[cat].append(doc)

        return {
            "patient": patient,
            "total_documents": len(patient_docs),
            "folders": folders
        }

    async def get_patient_lab_history(self, patient_id: str) -> List[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            cursor = self.mongo_db.documents.find({
                "patient_id": patient_id,
                "classification.predicted_category": "Laboratory"
            }, {"_id": 0}).sort("upload_timestamp", 1)
            return await cursor.to_list(length=500)
        return await self.local_store.get_patient_lab_history(patient_id)

    async def get_stats(self) -> Dict[str, Any]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            total = await self.mongo_db.documents.count_documents({})
            total_patients = await self.mongo_db.patients.count_documents({})
            needs_verification = await self.mongo_db.documents.count_documents({
                "$or": [
                    {"verification_status": {"$in": ["Needs Verification", "Pending Review"]}},
                    {"classification.needs_verification": True}
                ]
            })
            pipeline = [
                {"$group": {"_id": "$classification.predicted_category", "count": {"$sum": 1}}}
            ]
            agg = await self.mongo_db.documents.aggregate(pipeline).to_list(length=50)
            cat_counts = {item["_id"] or "Other": item["count"] for item in agg}

            return {
                "total_documents": total,
                "category_counts": cat_counts,
                "needs_verification": needs_verification,
                "total_patients": total_patients
            }
        return await self.local_store.get_stats()

    # ---- Doctors Management (Direct MongoDB) ----
    async def list_doctors(self) -> List[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            cursor = self.mongo_db.doctors.find({}, {"_id": 0})
            docs = await cursor.to_list(length=200)
            if docs:
                return docs
        return await self.local_store.list_doctors()

    async def save_doctor(self, doctor: Dict[str, Any]) -> str:
        doc_id = doctor.get("id") or f"usr-doc-{datetime.utcnow().strftime('%y%m%d%H%M%S')}"
        doctor["id"] = doc_id
        if "status" not in doctor:
            doctor["status"] = "Active"
        if "created_at" not in doctor:
            doctor["created_at"] = datetime.utcnow().isoformat()

        await self.local_store.save_doctor(doctor)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.doctors.update_one({"id": doc_id}, {"$set": doctor}, upsert=True)
        return doc_id

    async def get_doctor_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            doc = await self.mongo_db.doctors.find_one({"username": username}, {"_id": 0})
            if doc:
                return doc
        return await self.local_store.get_doctor_by_username(username)

    async def get_doctor(self, doc_id: str) -> Optional[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            doc = await self.mongo_db.doctors.find_one({"id": str(doc_id)}, {"_id": 0})
            if doc:
                return doc
        return await self.local_store.get_doctor(doc_id)

    async def delete_doctor(self, doc_id: str) -> bool:
        await self.local_store.delete_doctor(doc_id)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            res = await self.mongo_db.doctors.delete_one({"id": str(doc_id)})
            return res.deleted_count > 0
        return True

    # ---- HMS Bed Management (Direct MongoDB) ----
    async def list_beds(self) -> List[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            cursor = self.mongo_db.beds.find({}, {"_id": 0})
            beds = await cursor.to_list(length=200)
            if beds:
                return beds
        return await self.local_store.list_beds()

    async def admit_patient_to_bed(self, bed_number: str, patient_id: str, attending_doctor: str = "Dr. Sarah Jenkins", notes: str = "") -> Optional[Dict[str, Any]]:
        patient = await self.get_patient(patient_id)
        patient_name = patient.get("full_name", "Patient") if patient else "Patient"
        bed_update = {
            "status": "Occupied",
            "patient_id": patient_id,
            "patient_name": patient_name,
            "admitted_at": datetime.utcnow().isoformat(),
            "attending_doctor": attending_doctor,
            "notes": notes
        }
        await self.local_store.admit_patient_to_bed(bed_number, patient_id, attending_doctor, notes)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.beds.update_one({"bed_number": bed_number}, {"$set": bed_update})
            await self.mongo_db.patients.update_one(
                {"patient_id": patient_id},
                {"$set": {"admission_status": "Admitted", "bed_number": bed_number, "attending_doctor": attending_doctor}}
            )
            return await self.mongo_db.beds.find_one({"bed_number": bed_number}, {"_id": 0})
        return self.local_store.beds.get(bed_number)

    async def discharge_patient_from_bed(self, bed_number: str, notes: str = "") -> Optional[Dict[str, Any]]:
        bed = None
        if self.is_connected_to_mongo and self.mongo_db is not None:
            bed = await self.mongo_db.beds.find_one({"bed_number": bed_number}, {"_id": 0})
        if not bed:
            bed = self.local_store.beds.get(bed_number)

        pid = bed.get("patient_id") if bed else None
        bed_update = {
            "status": "Available",
            "patient_id": None,
            "patient_name": None,
            "admitted_at": None,
            "attending_doctor": None,
            "notes": notes or "Cleaned and available"
        }
        await self.local_store.discharge_patient_from_bed(bed_number, notes)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.beds.update_one({"bed_number": bed_number}, {"$set": bed_update})
            if pid:
                await self.mongo_db.patients.update_one(
                    {"patient_id": pid},
                    {"$set": {"admission_status": "Discharged / Outpatient", "bed_number": None}}
                )
            return await self.mongo_db.beds.find_one({"bed_number": bed_number}, {"_id": 0})
        return self.local_store.beds.get(bed_number)

    # ---- HMS Appointments (Direct MongoDB) ----
    async def list_appointments(self, status: Optional[str] = None, doctor_id: Optional[str] = None, patient_id: Optional[str] = None) -> List[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            query = {}
            if status:
                query["status"] = status
            if doctor_id:
                query["doctor_id"] = doctor_id
            if patient_id:
                query["patient_id"] = patient_id
            cursor = self.mongo_db.appointments.find(query, {"_id": 0}).sort("appointment_time", 1)
            apts = await cursor.to_list(length=500)
            if apts:
                return apts
        return await self.local_store.list_appointments(status, doctor_id, patient_id)

    async def save_appointment(self, apt: Dict[str, Any]) -> str:
        apt_id = apt.get("id") or f"apt-{datetime.utcnow().strftime('%y%m%d%H%M%S')}"
        apt["id"] = apt_id
        if "status" not in apt:
            apt["status"] = "Scheduled"
        await self.local_store.save_appointment(apt)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.appointments.update_one({"id": apt_id}, {"$set": apt}, upsert=True)
        return apt_id

    async def update_appointment_status(self, apt_id: str, status: str) -> Optional[Dict[str, Any]]:
        await self.local_store.update_appointment_status(apt_id, status)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.appointments.update_one({"id": apt_id}, {"$set": {"status": status}})
            return await self.mongo_db.appointments.find_one({"id": apt_id}, {"_id": 0})
        return self.local_store.appointments.get(apt_id)

    # ---- HMS Invoices & Billing (Direct MongoDB) ----
    async def list_invoices(self, patient_id: Optional[str] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            query = {}
            if patient_id:
                query["patient_id"] = patient_id
            if status:
                query["payment_status"] = status
            cursor = self.mongo_db.invoices.find(query, {"_id": 0}).sort("date", -1)
            invs = await cursor.to_list(length=500)
            if invs:
                return invs
        return await self.local_store.list_invoices(patient_id, status)

    async def save_invoice(self, inv: Dict[str, Any]) -> str:
        inv_id = inv.get("invoice_id") or f"INV-{datetime.utcnow().strftime('%Y%m%d-%H%M')}"
        inv["invoice_id"] = inv_id
        if "payment_status" not in inv:
            inv["payment_status"] = "Pending"
        if "date" not in inv:
            inv["date"] = datetime.utcnow().strftime("%Y-%m-%d")
        await self.local_store.save_invoice(inv)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.invoices.update_one({"invoice_id": inv_id}, {"$set": inv}, upsert=True)
        return inv_id

    async def pay_invoice(self, invoice_id: str, payment_method: str = "Cash / Card") -> Optional[Dict[str, Any]]:
        await self.local_store.pay_invoice(invoice_id, payment_method)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.invoices.update_one(
                {"invoice_id": invoice_id},
                {"$set": {"payment_status": "Paid", "payment_method": payment_method}}
            )
            return await self.mongo_db.invoices.find_one({"invoice_id": invoice_id}, {"_id": 0})
        return self.local_store.invoices.get(invoice_id)

    # ---- HMS Overview Dashboard (Direct MongoDB) ----
    async def get_hms_overview(self) -> Dict[str, Any]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            total_beds = await self.mongo_db.beds.count_documents({})
            occupied_beds = await self.mongo_db.beds.count_documents({"status": "Occupied"})
            bed_occupancy_rate = round((occupied_beds / total_beds * 100), 1) if total_beds > 0 else 0.0

            total_patients = await self.mongo_db.patients.count_documents({})
            admitted_patients = await self.mongo_db.patients.count_documents({"admission_status": "Admitted"})
            opd_patients = total_patients - admitted_patients

            active_doctors = await self.mongo_db.doctors.count_documents({"status": "Active"})

            pending_review_docs = await self.mongo_db.documents.count_documents({
                "$or": [
                    {"verification_status": {"$in": ["Needs Verification", "Pending Review"]}},
                    {"classification.needs_verification": True}
                ]
            })

            inv_pipeline = [
                {"$group": {
                    "_id": "$payment_status",
                    "total": {"$sum": "$total_amount"}
                }}
            ]
            inv_agg = await self.mongo_db.invoices.aggregate(inv_pipeline).to_list(length=20)
            total_rev = sum([item["total"] for item in inv_agg if item["_id"] == "Paid"])
            pending_rev = sum([item["total"] for item in inv_agg if item["_id"] != "Paid"])

            total_appts = await self.mongo_db.appointments.count_documents({})
            total_docs = await self.mongo_db.documents.count_documents({})

            return {
                "total_patients": total_patients,
                "admitted_patients": admitted_patients,
                "opd_patients": opd_patients,
                "total_beds": total_beds,
                "occupied_beds": occupied_beds,
                "available_beds": total_beds - occupied_beds,
                "bed_occupancy_rate": bed_occupancy_rate,
                "active_doctors": active_doctors,
                "total_appointments": total_appts,
                "pending_review_documents": pending_review_docs,
                "total_classified_documents": total_docs,
                "total_revenue": total_rev,
                "pending_revenue": pending_rev
            }

        return await self.local_store.get_hms_overview()


# Global database instance
db = DatabaseManager()
