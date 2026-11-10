from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import APP_TITLE, APP_VERSION, TARGET_CATEGORIES
from app.database.mongodb import db
from app.routes.upload import router as upload_router
from app.routes.classify import router as classify_router
from app.routes.laboratory import router as laboratory_router
from app.routes.prescription import router as prescription_router
from app.routes.radiology import router as radiology_router
from app.routes.summarize import router as summarize_router
from app.routes.trends import router as trends_router
from app.routes.verification import router as verification_router
from app.routes.documents import router as documents_router, load_sample_documents
from app.routes.auth import router as auth_router
from app.routes.patients import router as patients_router
from app.routes.hms import router as hms_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Connect to DB (live MongoDB or resilient persistent store)
    await db.connect()
    # Check if empty; if so, populate baseline samples
    stats = await db.get_stats()
    if stats["total_documents"] == 0:
        await load_sample_documents()
    yield
    # Shutdown
    await db.disconnect()

app = FastAPI(
    title=APP_TITLE,
    version=APP_VERSION,
    description="Intelligent Hospital Document Segregation, Biomedical Extraction, and Clinical Summarization Platform",
    lifespan=lifespan
)

# Enable CORS for frontend applications
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(upload_router)
app.include_router(classify_router)
app.include_router(laboratory_router)
app.include_router(prescription_router)
app.include_router(radiology_router)
app.include_router(summarize_router)
app.include_router(trends_router)
app.include_router(verification_router)
app.include_router(documents_router)
app.include_router(auth_router)
app.include_router(patients_router)
app.include_router(hms_router)

@app.get("/", tags=["Health"])
@app.get("/health", tags=["Health"])
async def health_check():
    stats = await db.get_stats()
    return {
        "status": "online",
        "app": APP_TITLE,
        "version": APP_VERSION,
        "database": "MongoDB (Active)" if db.is_connected_to_mongo else "Resilient Persistent Local Store (Active)",
        "categories_supported": TARGET_CATEGORIES,
        "total_documents": stats["total_documents"],
        "needs_verification": stats["needs_verification"],
        "models": {
            "classification": "Bio_ClinicalBERT (emilyalsentzer/Bio_ClinicalBERT)",
            "summarization": "FLAN-T5 (google/flan-t5-base)",
            "biomedical_ner": "scispaCy / Deterministic Clinical Ontology Rules",
            "ocr_engines": "PyMuPDF (Native) + Tesseract OCR / TrOCR ready"
        }
    }
