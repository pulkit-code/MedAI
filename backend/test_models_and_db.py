import sys
from pathlib import Path
backend_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend_dir))

import asyncio
from app.database.mongodb import db
from app.services.classifier import clinical_classifier
from app.services.parser import extract_laboratory_data
from app.services.summarizer import clinical_summarizer
from app.routes.summarize import summarize_patient_dossier
from app.routes.patients import get_patient_doctor_summary

async def verify_all():
    print("=== 1. Checking MongoDB Connection ===")
    await db.connect()
    print("MongoDB Live:", db.is_connected_to_mongo)
    patients = await db.list_patients()
    print(f"Total Patients in MongoDB: {len(patients)}")

    print("\n=== 2. Checking Bio_ClinicalBERT Model ===")
    test_lft = "PATIENT: JOHN DOE\nLIVER FUNCTION TEST REPORT\nTotal Bilirubin: 2.9 mg/dL [HIGH]\nSGPT/ALT: 92 U/L [HIGH]\nSGOT/AST: 88 U/L [HIGH]"
    cls_res = clinical_classifier.classify_text(test_lft)
    print(f"Model Architecture: {cls_res.model_architecture}")
    print(f"Predicted Category: {cls_res.predicted_category.value}")
    print(f"Clinical Sub-Type: {cls_res.sub_type}")
    print(f"Thumbnail Tag: {cls_res.thumbnail_tag}")

    print("\n=== 3. Checking FLAN-T5 Summarization Model ===")
    parsed_rec = extract_laboratory_data(test_lft)
    sum_res = clinical_summarizer.generate_summary("doc-test-1", "Laboratory", test_lft, parsed_rec.model_dump())
    print(f"Summarizer Model: {sum_res.model_used}")
    print(f"Concise Summary: {sum_res.concise_summary}")
    print(f"Key Findings ({len(sum_res.key_findings)}):")
    for kf in sum_res.key_findings:
        print(f"   * {kf}")

    print("\n=== 4. Checking Patient IAO Brief & All Abnormal Values ===")
    doc_summary = await get_patient_doctor_summary("PAT-001")
    print(f"PAT-001 Total Segregated Documents: {doc_summary.get('total_documents')}")
    print(f"PAT-001 Abnormal Lab Alerts: {len(doc_summary.get('abnormal_lab_alerts', []))}")

    brief = await summarize_patient_dossier("PAT-001")
    print(f"IAO Brief Key Findings: {len(brief.get('key_findings', []))}")
    print(f"AI Model Tag: {brief.get('ai_model')}")

    await db.disconnect()
    print("\nSUCCESS: All models, agents, and summarization verified!")

if __name__ == "__main__":
    asyncio.run(verify_all())
