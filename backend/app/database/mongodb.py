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
                    "notes": "Ready for ambulance triage"
                },
                "GW-101": {
                    "bed_number": "GW-101",
                    "ward": "General Medicine (Male)",
                    "bed_type": "Standard Electric",
                    "status": "Available",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Regular inpatient bed"
                },
                "GW-102": {
                    "bed_number": "GW-102",
                    "ward": "General Medicine (Male)",
                    "bed_type": "Standard Electric",
                    "status": "Occupied",
                    "patient_id": "PAT-001",
                    "patient_name": "Eleanor Vance",
                    "admitted_at": "2026-11-07T14:00:00",
                    "attending_doctor": "Dr. Sarah Jenkins",
                    "notes": "Step-down observation"
                },
                "GW-201": {
                    "bed_number": "GW-201",
                    "ward": "General Medicine (Female)",
                    "bed_type": "Standard Electric",
                    "status": "Available",
                    "patient_id": None,
                    "patient_name": None,
                    "admitted_at": None,
                    "attending_doctor": None,
                    "notes": "Ready for admission"
                },
                "GW-202": {
                    "bed_number": "GW-202",
                    "ward": "General Medicine (Female)",
                    "bed_type": "Oxygen Enriched",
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
        # Sync patient if present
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
        """Generates next unique patient identifier (e.g. PAT-2026-0001)."""
        year = datetime.utcnow().year
        existing_ids = [pid for pid in self.patients.keys() if pid.startswith(f"PAT-{year}-")]
        next_num = len(existing_ids) + 1
        new_id = f"PAT-{year}-{next_num:04d}"
        while new_id in self.patients:
            next_num += 1
            new_id = f"PAT-{year}-{next_num:04d}"
        return new_id

    async def save_patient(self, patient: Dict[str, Any]) -> str:
        pid = str(patient.get("patient_id"))
        if not pid or pid == "None":
            pid = await self.generate_patient_id()
            patient["patient_id"] = pid
        # Ensure full_name and name are synchronized
        full_name = patient.get("full_name") or patient.get("name") or "Unknown"
        patient["full_name"] = full_name
        patient["name"] = full_name
        if "admission_status" not in patient:
            patient["admission_status"] = "Outpatient"
        self.patients[pid] = patient
        self._save()
        return pid

    async def get_patient(self, patient_id: str) -> Optional[Dict[str, Any]]:
        p = self.patients.get(str(patient_id))
        if p:
            if "full_name" not in p and "name" in p:
                p["full_name"] = p["name"]
            elif "name" not in p and "full_name" in p:
                p["name"] = p["full_name"]
        return p

    async def update_patient(self, patient_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        pid = str(patient_id)
        if pid in self.patients:
            self.patients[pid].update(updates)
            if "full_name" in self.patients[pid] and "name" not in updates:
                self.patients[pid]["name"] = self.patients[pid]["full_name"]
            self._save()
            return self.patients[pid]
        return None

    async def get_patient_with_folders(self, patient_id: str) -> Optional[Dict[str, Any]]:
        patient = await self.get_patient(patient_id)
        if not patient:
            docs_for_p = [d for d in self.documents.values() if d.get("patient_id") == patient_id]
            if docs_for_p:
                p_name = docs_for_p[0].get("patient_name", "Unknown")
                patient = {
                    "patient_id": patient_id,
                    "full_name": p_name,
                    "name": p_name,
                    "age": docs_for_p[0].get("patient_age", 45),
                    "gender": docs_for_p[0].get("patient_gender", "M"),
                    "created_at": datetime.utcnow().isoformat()
                }
            else:
                return None

        linked_docs = [
            d for d in self.documents.values()
            if d.get("patient_id") == patient_id
        ]
        linked_docs.sort(key=lambda d: d.get("upload_timestamp", ""), reverse=True)

        folders = {
            "Laboratory": [],
            "Radiology": [],
            "Prescription": [],
            "Discharge Summary": [],
            "Consultation": [],
            "Other": []
        }
        for doc in linked_docs:
            cat = doc.get("classification", {}).get("predicted_category", "Other")
            doc_copy = dict(doc)
            doc_copy["image_url"] = f"/api/documents/{doc.get('id')}/image"
            doc_copy["has_image"] = True
            if cat in folders:
                folders[cat].append(doc_copy)
            else:
                folders["Other"].append(doc_copy)

        return {
            "patient": patient,
            "total_documents": len(linked_docs),
            "folders": folders,
            "documents": linked_docs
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
            results = [
                d for d in results 
                if d.get("classification", {}).get("predicted_category") == category
            ]
        if verification_status:
            # Flexible matching for review statuses
            if verification_status in ["Needs Verification", "Pending Review"]:
                results = [
                    d for d in results 
                    if d.get("verification_status") in ["Needs Verification", "Pending Review"]
                    or d.get("classification", {}).get("needs_verification", False) is True
                ]
            else:
                results = [
                    d for d in results 
                    if d.get("verification_status") == verification_status
                ]
        if patient_id:
            results = [
                d for d in results 
                if d.get("patient_id") == patient_id
            ]
        if search:
            s = search.lower()
            results = [
                d for d in results 
                if s in d.get("filename", "").lower() 
                or s in d.get("patient_name", "").lower() 
                or s in d.get("raw_text", "").lower()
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
            # Attach doc count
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
    Manages MongoDB connection with transparent local failover.
    """
    def __init__(self):
        self.is_connected_to_mongo = False
        self.motor_client = None
        self.mongo_db = None
        data_file = Path(__file__).resolve().parent.parent.parent / "data" / "db_store.json"
        self.local_store = LocalDocumentStore(data_file)

    async def connect(self):
        try:
            from motor.motor_asyncio import AsyncIOMotorClient
            client = AsyncIOMotorClient(MONGODB_URL, serverSelectionTimeoutMS=1500)
            await client.admin.command('ping')
            self.motor_client = client
            self.mongo_db = client[DATABASE_NAME]
            self.is_connected_to_mongo = True
            logger.info("Successfully connected to live MongoDB server.")
        except Exception as e:
            self.is_connected_to_mongo = False
            logger.info(f"MongoDB not available at {MONGODB_URL} ({e}). Using local persistent document store.")

    async def disconnect(self):
        if self.motor_client:
            self.motor_client.close()
            self.is_connected_to_mongo = False

    async def save_document(self, doc: Dict[str, Any]) -> str:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            doc_id = str(doc.get("id"))
            await self.mongo_db.documents.update_one({"id": doc_id}, {"$set": doc}, upsert=True)
            await self.local_store.save_document(doc)
            return doc_id
        return await self.local_store.save_document(doc)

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
        return await self.local_store.list_documents(
            category=category,
            verification_status=verification_status,
            patient_id=patient_id,
            search=search
        )

    async def update_document(self, doc_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.documents.update_one({"id": str(doc_id)}, {"$set": updates})
        return await self.local_store.update_document(doc_id, updates)

    async def delete_document(self, doc_id: str) -> bool:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.documents.delete_one({"id": str(doc_id)})
        return await self.local_store.delete_document(doc_id)

    async def get_patient_lab_history(self, patient_id: str) -> List[Dict[str, Any]]:
        return await self.local_store.get_patient_lab_history(patient_id)

    async def generate_patient_id(self) -> str:
        return await self.local_store.generate_patient_id()

    async def save_patient(self, patient: Dict[str, Any]) -> str:
        pid = await self.local_store.save_patient(patient)
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.patients.update_one({"patient_id": pid}, {"$set": patient}, upsert=True)
        return pid

    async def get_patient(self, patient_id: str) -> Optional[Dict[str, Any]]:
        return await self.local_store.get_patient(patient_id)

    async def update_patient(self, patient_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if self.is_connected_to_mongo and self.mongo_db is not None:
            await self.mongo_db.patients.update_one({"patient_id": str(patient_id)}, {"$set": updates})
        return await self.local_store.update_patient(patient_id, updates)

    async def get_patient_with_folders(self, patient_id: str) -> Optional[Dict[str, Any]]:
        return await self.local_store.get_patient_with_folders(patient_id)

    async def list_patients(self) -> List[Dict[str, Any]]:
        return await self.local_store.list_patients()

    async def list_doctors(self) -> List[Dict[str, Any]]:
        return await self.local_store.list_doctors()

    async def save_doctor(self, doctor: Dict[str, Any]) -> str:
        return await self.local_store.save_doctor(doctor)

    async def get_doctor_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        return await self.local_store.get_doctor_by_username(username)

    async def get_doctor(self, doc_id: str) -> Optional[Dict[str, Any]]:
        return await self.local_store.get_doctor(doc_id)

    async def delete_doctor(self, doc_id: str) -> bool:
        return await self.local_store.delete_doctor(doc_id)

    async def get_stats(self) -> Dict[str, Any]:
        return await self.local_store.get_stats()

    # ---- HMS Delegations ----
    async def list_beds(self) -> List[Dict[str, Any]]:
        return await self.local_store.list_beds()

    async def admit_patient_to_bed(self, bed_number: str, patient_id: str, attending_doctor: str = "Dr. Sarah Jenkins", notes: str = "") -> Optional[Dict[str, Any]]:
        return await self.local_store.admit_patient_to_bed(bed_number, patient_id, attending_doctor, notes)

    async def discharge_patient_from_bed(self, bed_number: str, notes: str = "") -> Optional[Dict[str, Any]]:
        return await self.local_store.discharge_patient_from_bed(bed_number, notes)

    async def list_appointments(self, status: Optional[str] = None, doctor_id: Optional[str] = None, patient_id: Optional[str] = None) -> List[Dict[str, Any]]:
        return await self.local_store.list_appointments(status, doctor_id, patient_id)

    async def save_appointment(self, apt: Dict[str, Any]) -> str:
        return await self.local_store.save_appointment(apt)

    async def update_appointment_status(self, apt_id: str, status: str) -> Optional[Dict[str, Any]]:
        return await self.local_store.update_appointment_status(apt_id, status)

    async def list_invoices(self, patient_id: Optional[str] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
        return await self.local_store.list_invoices(patient_id, status)

    async def save_invoice(self, inv: Dict[str, Any]) -> str:
        return await self.local_store.save_invoice(inv)

    async def pay_invoice(self, invoice_id: str, payment_method: str = "Cash / Card") -> Optional[Dict[str, Any]]:
        return await self.local_store.pay_invoice(invoice_id, payment_method)

    async def get_hms_overview(self) -> Dict[str, Any]:
        return await self.local_store.get_hms_overview()


# Global database instance
db = DatabaseManager()
