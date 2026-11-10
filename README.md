# HospitalDocAI: Intelligent Clinical Document Segregation & Summarization Engine

**HospitalDocAI** is an enterprise-grade AI healthcare platform featuring multi-role authentication (Hospital Admin & Attending Doctor), auto-generated Patient IDs, foreign-key linked document segregation, patient folder trees, and holistic clinical summarization.

---

## 🔐 Multi-Role Access & Capabilities

| Feature | 🏥 Hospital Admin Panel | 🩺 Attending Doctor Panel |
| :--- | :--- | :--- |
| **Authentication** | `admin@hospital.com` / `admin123` | `doctor@hospital.com` / `doctor123` |
| **Patient Management** | **Auto-Generates Patient IDs** (`PAT-2026-XXXX`) & creates complete patient profiles with demographics, blood group, allergies, and chronic conditions. | **Patient ID Search Bar**: Instant lookup by ID (e.g. `PAT-001`, `PAT-2026-XXXX`) or patient name. |
| **Document Insertion** | Uploads & inserts hospital files assigned to specific `patient_id` as foreign key. | Inspects categorized clinical folders (`Laboratory`, `Radiology`, `Prescription`, `Discharge Summary`, `Consultation`). |
| **Folder Segregation** | Documents are automatically classified by **Bio_ClinicalBERT** and saved into physical patient-specific folders (`uploads/{patient_id}/{category}/`). | Views organized document folder trees with parameter-level calculations and abnormal alerts. |
| **Clinical Intelligence** | Confidence guardrails & human-in-the-loop verification review. | **Holistic AI Clinical Summary (FLAN-T5)**: Multi-document synthesis aggregating abnormal lab tests, active medications, and imaging impressions. |
| **Clinical Notes** | Registers initial intake observations. | Records and appends physician clinical attestation notes to patient file. |

---

## 🏥 Architecture Overview

```
HospitalDocAI/
├── backend/
│   ├── app/
│   │   ├── main.py                   # FastAPI REST service & CORS orchestrator
│   │   ├── config.py                 # Clinical thresholds & category settings
│   │   ├── database/
│   │   │   ├── models.py             # UserProfile, PatientProfile & Document Schemas
│   │   │   └── mongodb.py            # MongoDB (Motor) with local persistent store failover
│   │   ├── services/
│   │   │   ├── ingestion.py          # PyMuPDF & Tesseract OCR File Ingestion
│   │   │   ├── classifier.py         # Bio_ClinicalBERT Document Classification (6 classes)
│   │   │   ├── parser.py             # Deterministic Biomedical Regex & Reference Intervals
│   │   │   ├── summarizer.py         # FLAN-T5 Clinical Instruction Summarizer (SOAP notes)
│   │   │   ├── guardrails.py         # Confidence Guardrail (Needs Verification flag)
│   │   │   └── trends.py             # Longitudinal Patient Lab Trends for Recharts
│   │   └── routes/
│   │       ├── auth.py               # POST /auth/login (Role authentication)
│   │       ├── patients.py           # Patient ID Gen, Directory & Doctor Multi-Doc Summary
│   │       ├── upload.py             # POST /upload (Foreign Key Linked Ingestion)
│   │       ├── classify.py           # POST /classify (Bio_ClinicalBERT 6 Target Classes)
│   │       ├── laboratory.py         # GET /laboratory/{id} (Analyte Range Calculations)
│   │       ├── prescription.py       # GET /prescription/{id} (Medications, AI Indications)
│   │       ├── radiology.py          # GET /radiology/{id} (Findings & Diagnostic Impression)
│   │       ├── summarize.py          # POST /summarize (FLAN-T5 SOAP Summary Generation)
│   │       ├── trends.py             # GET /trends/{patient_id} (Longitudinal Timeline Data)
│   │       ├── verification.py       # Human-in-the-Loop Review Endpoints
│   │       └── documents.py          # Document Repository CRUD & Demo Seeder
│   ├── sample_pdfs/                  # Authentic Styled Sample Hospital PDFs
│   ├── test_api.py                   # Automated API integration test suite
│   ├── train_and_evaluate.py         # Stratified split & Bio_ClinicalBERT evaluation pipeline
│   └── requirements.txt              # Backend Dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LoginModal.jsx        # Multi-role authentication modal with 1-click demo login
│   │   │   ├── RegisterPatientModal.jsx # Auto-ID generation & patient profile creator
│   │   │   ├── DoctorPanel.jsx       # Doctor ID Search, Holistic Summary & Folder Explorer
│   │   │   ├── Navbar.jsx            # Active role badge, quick role toggle & logout
│   │   │   ├── DashboardStats.jsx    # Telemetry metrics overview & verification counters
│   │   │   ├── CategoryCards.jsx     # 6 interactive category segregation cards
│   │   │   ├── DocumentUpload.jsx    # Target patient selector & engine ingestion uploader
│   │   │   ├── DocumentList.jsx      # Segregated document repository view
│   │   │   ├── LaboratoryView.jsx    # Structured lab table with Low/Normal/High badges
│   │   │   ├── PrescriptionView.jsx  # Medication cards, AI indications & safety disclaimers
│   │   │   ├── RadiologyView.jsx     # Modality, findings & impression cards
│   │   │   ├── DischargeView.jsx     # Inpatient summary, hospital course & discharge meds
│   │   │   ├── ClinicalSummaryPanel.jsx # FLAN-T5 SOAP breakdown & actionable highlights
│   │   │   ├── HistoricalTrends.jsx  # Recharts dynamic longitudinal trajectory graphs
│   │   │   └── VerificationPanel.jsx # Human-in-the-loop verification review modal
│   │   ├── App.jsx                   # Role-aware workspace layout
│   │   ├── main.jsx                  # React 19 entrypoint
│   │   └── index.css                 # Tailwind CSS 4 styling
│   ├── vite.config.js                # Vite bundler with backend proxy
│   └── package.json                  # Frontend NPM Manifest
├── sample_pdfs/                      # Real generated hospital PDF documents for testing
├── start_all.bat                     # 1-Click launcher for both Backend & Frontend
├── run_backend.bat                   # 1-Click launcher for FastAPI backend
└── run_frontend.bat                  # 1-Click launcher for React UI
```

---

## 🚀 Live Application URLs

* **React Frontend Dashboard:** [http://localhost:5173](http://localhost:5173)
* **FastAPI Backend Server:** [http://127.0.0.1:8000](http://127.0.0.1:8000)
* **Swagger API Documentation:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
