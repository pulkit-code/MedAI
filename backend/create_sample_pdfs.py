import fitz  # PyMuPDF
from pathlib import Path

OUTPUT_DIR = Path(__file__).resolve().parent.parent / "sample_pdfs"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

def create_pdf(filename: str, title: str, sections: list):
    doc = fitz.open()
    page = doc.new_page(width=612, height=792) # Standard Letter size

    # Header banner
    page.draw_rect(fitz.Rect(36, 36, 576, 85), color=(0.1, 0.3, 0.6), fill=(0.94, 0.97, 1.0))
    page.insert_text(fitz.Point(50, 60), "ST. JUDE MEMORIAL HOSPITAL & MEDICAL CENTER", fontsize=14, fontname="helv", color=(0.1, 0.25, 0.55))
    page.insert_text(fitz.Point(50, 78), title.upper(), fontsize=11, fontname="helv", color=(0.2, 0.4, 0.7))

    y = 105
    for sec_title, lines in sections:
        if sec_title:
            page.draw_rect(fitz.Rect(36, y, 576, y + 18), color=(0.85, 0.85, 0.85), fill=(0.92, 0.93, 0.95))
            page.insert_text(fitz.Point(42, y + 13), sec_title, fontsize=10, fontname="helv", color=(0.1, 0.1, 0.2))
            y += 26

        for line in lines:
            page.insert_text(fitz.Point(42, y), line, fontsize=9, fontname="helv", color=(0.2, 0.2, 0.2))
            y += 15
        y += 8

    # Footer
    page.draw_line(fitz.Point(36, 750), fitz.Point(576, 750), color=(0.8, 0.8, 0.8))
    page.insert_text(fitz.Point(42, 765), "HospitalDocAI Clinical Document Pipeline - Confidential Electronic Health Record", fontsize=8, fontname="helv", color=(0.5, 0.5, 0.5))

    pdf_path = OUTPUT_DIR / filename
    doc.save(str(pdf_path))
    doc.close()
    print(f"Created sample PDF: {pdf_path}")


def generate_all():
    # 1. Laboratory PDF
    create_pdf(
        "Sample_CBC_Lab_Report.pdf",
        "Clinical Pathology & Biochemistry Laboratory Report",
        [
            ("PATIENT & SPECIMEN METADATA", [
                "Patient Name: Eleanor Vance                Patient ID: PAT-001",
                "Age: 58 years    Gender: Female             Collection Date: 2026-03-12",
                "Specimen: Whole Blood / Serum (EDTA)       Attending: Dr. Sarah Jenkins, MD",
                "Referring Clinic: Internal Medicine Dept   Lab Accession: LAB-2026-99214"
            ]),
            ("COMPLETE BLOOD COUNT (CBC) & METABOLIC TEST PANEL", [
                "Test Parameter              Observed Value    Unit       Biological Reference Range    Status",
                "---------------------------------------------------------------------------------------------",
                "Hemoglobin                  10.8              g/dL       (12.0 - 15.5)                 LOW",
                "RBC Count                   3.8               10^6/uL    (4.0 - 5.2)                   LOW",
                "WBC Count                   8.4               10^3/uL    (4.0 - 11.0)                  NORMAL",
                "Platelets                   245               10^3/uL    (150 - 450)                   NORMAL",
                "Fasting Blood Glucose       138               mg/dL      (70 - 100)                    HIGH",
                "HbA1c                       6.8               %          (4.0 - 5.7)                   HIGH",
                "Serum Creatinine            1.1               mg/dL      (0.6 - 1.2)                   NORMAL",
                "Blood Urea Nitrogen         18                mg/dL      (7 - 20)                      NORMAL",
                "Total Cholesterol           218               mg/dL      (125 - 200)                   HIGH",
                "Triglycerides               185               mg/dL      (50 - 150)                    HIGH",
                "HDL Cholesterol             42                mg/dL      (40 - 60)                     NORMAL",
                "LDL Cholesterol             139               mg/dL      (50 - 100)                    HIGH",
                "Potassium                   4.2               mEq/L      (3.5 - 5.0)                   NORMAL",
                "Sodium                      141               mEq/L      (135 - 145)                   NORMAL"
            ]),
            ("PATHOLOGIST CLINICAL INTERPRETATION & ADVISORY", [
                "1. Hemoglobin & RBC deficit consistent with mild microcytic normochromic anemia.",
                "2. Fasting glucose (138 mg/dL) & elevated HbA1c (6.8%) signify impaired glycemic regulation.",
                "3. Elevated Total Cholesterol and LDL cholesterol indicate dyslipidemia warranting lipid management.",
                "Reporting Biochemist: Dr. R. Gomez, PhD, DABCC [Digitally Verified]"
            ])
        ]
    )

    # 2. Radiology PDF
    create_pdf(
        "Sample_Chest_XRay_Radiology.pdf",
        "Department of Diagnostic Radiology & Imaging",
        [
            ("EXAMINATION & PATIENT DETAILS", [
                "Patient Name: Eleanor Vance                Patient ID: PAT-001",
                "Age: 58 years    Gender: Female             Examination Date: 2026-03-14",
                "Modality: Diagnostic X-Ray (Chest PA View) Accession #: RAD-2026-8812",
                "Referring Physician: Dr. Sarah Jenkins, MD Ordering Dept: Ambulatory Clinic"
            ]),
            ("CLINICAL INDICATION & HISTORY", [
                "58-year-old female presenting with 3-week history of mild dyspnea on exertion and dry cough.",
                "Evaluate for focal consolidations, cardiomegaly, or pleural effusions."
            ]),
            ("DETAILED RADIOLOGICAL FINDINGS", [
                "- Trachea is midline. Cardiomediastinal silhouette is normal in size and contour (CTR < 0.50).",
                "- Lungs: Normal lung inflation bilaterally. No focal airspace consolidation, infiltrates, or mass.",
                "- Pleural spaces: Costophrenic and cardiophrenic angles are clear. No pleural effusion.",
                "- Osseous structures: Visualized thoracic cage and ribs show no acute fracture or lytic lesion.",
                "- Soft tissues: Visualized chest wall soft tissues are unremarkable."
            ]),
            ("DIAGNOSTIC IMPRESSION", [
                "No acute cardiopulmonary disease. Clear lung fields without pneumonia, edema, or pneumothorax.",
                "Normal cardiac silhouette. Routine follow-up recommended as clinically indicated.",
                "Reporting Radiologist: Dr. Marcus Sterling, MD, FACR [Signature On File]"
            ])
        ]
    )

    # 3. Prescription PDF
    create_pdf(
        "Sample_Cardiometabolic_Prescription.pdf",
        "Outpatient Pharmacotherapy & Prescription Order",
        [
            ("CLINICAL ENCOUNTER METADATA", [
                "Clinic: Metropolitan Cardiometabolic Care Center",
                "Patient Name: Eleanor Vance                Patient ID: PAT-001",
                "Date: 2026-03-15                           Rx Order ID: RX-2026-55214",
                "Attending Physician: Dr. Sarah Jenkins, MD (License # MED-88492)"
            ]),
            ("REPORTED SYMPTOMS & EVALUATION", [
                "Fatigue, mild exertional dyspnea, elevated home fasting glucose readings, occasional dyspepsia.",
                "Vitals: BP 138/86 mmHg, Pulse 76 bpm, BMI 27.8 kg/m2."
            ]),
            ("PRESCRIBED MEDICATIONS & REGIMEN", [
                "Rx Prescribed Formulary:",
                "1. Tab Metformin 500 mg - 1-0-1 (Twice daily with meals) for 30 days.",
                "2. Tab Atorvastatin 20 mg - 0-0-1 (Once daily at bedtime) for 30 days.",
                "3. Tab Lisinopril 10 mg - 1-0-0 (Once daily morning) for 30 days.",
                "4. Tab Pantoprazole 40 mg - 1-0-0 (Once daily morning before food) for 14 days.",
                "5. Tab Paracetamol 650 mg - PRN (As needed for mild headache or fever, max 3 tabs/day)."
            ]),
            ("PHYSICIAN CLINICAL INSTRUCTIONS & DIETARY ORDERS", [
                "- Low-glycemic dietary regimen with reduced saturated fats.",
                "- Log fasting blood glucose daily before breakfast.",
                "- Return for repeat HbA1c and metabolic panel in 90 days."
            ])
        ]
    )

    # 4. Discharge Summary PDF
    create_pdf(
        "Sample_Inpatient_Discharge_Summary.pdf",
        "Department of General Surgery - Inpatient Discharge Summary",
        [
            ("ADMISSION & DISCHARGE RECORD", [
                "Patient Name: Marcus Brody                 Patient ID: PAT-002",
                "Age: 42 years    Gender: Male              Date of Admission: 2026-03-05",
                "Attending Surgeon: Dr. Robert Chen, FACS   Date of Discharge: 2026-03-10",
                "Inpatient Service: Acute General Surgery   Length of Stay: 5 days"
            ]),
            ("PRIMARY & SECONDARY DIAGNOSES", [
                "Primary Diagnosis: Acute calculous cholecystitis with localized pericholecystic inflammation.",
                "Secondary Diagnosis: Essential hypertension (controlled on outpatient oral regimen)."
            ]),
            ("SURGICAL PROCEDURE PERFORMED", [
                "Laparoscopic Cholecystectomy (Performed on 2026-03-06 under general anesthesia).",
                "Operative Findings: Distended, acutely inflamed gallbladder with multiple gallstones."
            ]),
            ("HOSPITAL COURSE & DISCHARGE CONDITION", [
                "42-year-old male admitted with right upper quadrant abdominal pain and positive Murphy's sign.",
                "Underwent successful uncomplicated laparoscopic cholecystectomy on hospital day 2.",
                "Post-operative course was uneventful. Tolerated regular diet and ambulating well.",
                "Condition on Discharge: Stable and afebrile. Trocar port wounds clean and dry."
            ]),
            ("DISCHARGE MEDICATIONS & FOLLOW-UP", [
                "1. Tab Amoxicillin 500 mg every 8 hours for 5 days.",
                "2. Tab Paracetamol 650 mg PRN for mild surgical site discomfort.",
                "3. Tab Pantoprazole 40 mg once daily before breakfast for 7 days.",
                "Follow-up: Return to Surgical Clinic in 10 days for wound check."
            ])
        ]
    )

if __name__ == "__main__":
    generate_all()
