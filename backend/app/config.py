import os
from pathlib import Path

# Base Paths
BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"
SAMPLE_DATA_DIR = BASE_DIR / "sample_data"
PREVIEW_DIR = BASE_DIR / "previews"

# Ensure directories exist
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
SAMPLE_DATA_DIR.mkdir(parents=True, exist_ok=True)
PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

# App Configuration
APP_TITLE = "HospitalDocAI - Clinical Document Segregation & Summarization Engine"
APP_VERSION = "2.5.0"

# MongoDB Configuration
MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "hospital_doc_ai")

# Classification Categories
TARGET_CATEGORIES = [
    "Laboratory",
    "Radiology",
    "Prescription",
    "Discharge Summary",
    "Consultation",
    "Other"
]

# Clinical Confidence Threshold (Human-in-the-Loop guardrail: 75% threshold)
CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.75"))

# Storage Quota Configuration: 2 GB maximum storage allocated per patient
PATIENT_STORAGE_QUOTA_BYTES = int(os.getenv("PATIENT_STORAGE_QUOTA_BYTES", str(2 * 1024 * 1024 * 1024)))  # 2 GB = 2,147,483,648 bytes
PATIENT_STORAGE_QUOTA_GB = 2.0

# Models Configuration
BIO_CLINICALBERT_MODEL_NAME = "emilyalsentzer/Bio_ClinicalBERT"
FLAN_T5_MODEL_NAME = "google/flan-t5-base"
