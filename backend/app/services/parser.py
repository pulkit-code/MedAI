import re
import logging
from typing import Dict, List, Any, Optional, Tuple
from app.database.models import (
    LabParameter, LaboratoryRecord, ValueStatus,
    MedicationItem, PrescriptionRecord,
    RadiologyRecord, DischargeSummaryRecord, ConsultationRecord
)

logger = logging.getLogger("hospital_doc_ai.parser")

# Standard Reference Ranges Dictionary for Common Clinical Lab Tests
STANDARD_LAB_RANGES = {
    "hemoglobin": {"min": 12.0, "max": 17.5, "unit": "g/dL"},
    "rbc": {"min": 4.0, "max": 5.9, "unit": "10^6/uL"},
    "wbc": {"min": 4.0, "max": 11.0, "unit": "10^3/uL"},
    "platelets": {"min": 150.0, "max": 450.0, "unit": "10^3/uL"},
    "fasting blood glucose": {"min": 70.0, "max": 100.0, "unit": "mg/dL"},
    "glucose": {"min": 70.0, "max": 140.0, "unit": "mg/dL"},
    "hba1c": {"min": 4.0, "max": 5.7, "unit": "%"},
    "serum creatinine": {"min": 0.6, "max": 1.2, "unit": "mg/dL"},
    "creatinine": {"min": 0.6, "max": 1.2, "unit": "mg/dL"},
    "blood urea nitrogen": {"min": 7.0, "max": 20.0, "unit": "mg/dL"},
    "bun": {"min": 7.0, "max": 20.0, "unit": "mg/dL"},
    "uric acid": {"min": 3.5, "max": 7.2, "unit": "mg/dL"},
    "total cholesterol": {"min": 125.0, "max": 200.0, "unit": "mg/dL"},
    "cholesterol": {"min": 125.0, "max": 200.0, "unit": "mg/dL"},
    "triglycerides": {"min": 50.0, "max": 150.0, "unit": "mg/dL"},
    "hdl cholesterol": {"min": 40.0, "max": 60.0, "unit": "mg/dL"},
    "ldl cholesterol": {"min": 50.0, "max": 100.0, "unit": "mg/dL"},
    "sgot": {"min": 10.0, "max": 40.0, "unit": "U/L"},
    "ast": {"min": 10.0, "max": 40.0, "unit": "U/L"},
    "sgpt": {"min": 7.0, "max": 56.0, "unit": "U/L"},
    "alt": {"min": 7.0, "max": 56.0, "unit": "U/L"},
    "bilirubin": {"min": 0.2, "max": 1.2, "unit": "mg/dL"},
    "alkaline phosphatase": {"min": 44.0, "max": 147.0, "unit": "U/L"},
    "alp": {"min": 44.0, "max": 147.0, "unit": "U/L"},
    "sodium": {"min": 135.0, "max": 145.0, "unit": "mEq/L"},
    "potassium": {"min": 3.5, "max": 5.0, "unit": "mEq/L"},
    "chloride": {"min": 96.0, "max": 106.0, "unit": "mEq/L"},
    "calcium": {"min": 8.5, "max": 10.5, "unit": "mg/dL"},
    "tsh": {"min": 0.4, "max": 4.0, "unit": "uIU/mL"}
}

# Medication Clinical Indications Knowledgebase
MEDICATION_INDICATIONS = {
    "metformin": "Type 2 Diabetes Mellitus glycemic regulation",
    "glimepiride": "Type 2 Diabetes Mellitus management (sulfonylurea)",
    "empagliflozin": "Type 2 Diabetes & cardiovascular risk reduction",
    "atorvastatin": "Hyperlipidemia / hypercholesterolemia & cardiovascular prophylaxis",
    "rosuvastatin": "Dyslipidemia & atherosclerotic cardiovascular disease management",
    "amoxicillin": "Bacterial respiratory, ENT, or skin infection",
    "azithromycin": "Bacterial respiratory tract infection / atypical pathogens",
    "ciprofloxacin": "Bacterial urinary tract or gastrointestinal infection",
    "ceftriaxone": "Severe bacterial systemic or pulmonary infection",
    "lisinopril": "Hypertension & heart failure management (ACE inhibitor)",
    "amlodipine": "Hypertension & chronic stable angina (Calcium channel blocker)",
    "losartan": "Hypertension & diabetic nephropathy prevention (ARB)",
    "telmisartan": "Essential hypertension & cardiovascular event reduction",
    "metoprolol": "Hypertension, angina pectoris, & post-myocardial infarction",
    "carvedilol": "Congestive heart failure & systemic hypertension",
    "pantoprazole": "Gastroesophageal reflux disease (GERD) & peptic ulcer protection",
    "omeprazole": "Acid reflux, gastritis, & dyspepsia relief (Proton pump inhibitor)",
    "paracetamol": "Analgesia (mild-to-moderate pain) & antipyresis (fever reduction)",
    "ibuprofen": "Non-steroidal anti-inflammatory (NSAID) for pain & swelling",
    "aspirin": "Antiplatelet aggregation for secondary cardiovascular prevention",
    "clopidogrel": "Antiplatelet therapy preventing atherothrombotic events",
    "salbutamol": "Bronchospasm in asthma & chronic obstructive pulmonary disease",
    "montelukast": "Allergic rhinitis & asthma prophylaxis",
    "levothyroxine": "Hypothyroidism hormone replacement therapy",
    "furosemide": "Edema secondary to congestive heart failure / renal disease (loop diuretic)"
}


def parse_reference_range(range_str: str) -> Tuple[Optional[float], Optional[float]]:
    """
    Parses a reference range string into (min_val, max_val).
    Handles patterns: '12.0 - 15.5', '< 200', '> 40', '70 to 99', 'up to 1.2'.
    """
    if not range_str:
        return None, None

    clean = range_str.lower().strip()
    # Pattern: 12.0 - 15.5 or 12.0 to 15.5
    dash_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)", clean)
    if dash_match:
        try:
            return float(dash_match.group(1)), float(dash_match.group(2))
        except ValueError:
            pass

    # Pattern: < 200 or <= 140
    less_match = re.search(r"(?:<|<=|less than|up to)\s*(\d+(?:\.\d+)?)", clean)
    if less_match:
        try:
            return 0.0, float(less_match.group(1))
        except ValueError:
            pass

    # Pattern: > 40 or >= 50
    greater_match = re.search(r"(?:>|>=|greater than)\s*(\d+(?:\.\d+)?)", clean)
    if greater_match:
        try:
            return float(greater_match.group(1)), 9999.0
        except ValueError:
            pass

    return None, None


def evaluate_value_status(
    value: float,
    min_ref: Optional[float],
    max_ref: Optional[float],
    test_name: str = ""
) -> Tuple[ValueStatus, str]:
    """
    Evaluates value against reference boundaries and returns (ValueStatus, interpretation).
    """
    if min_ref is None and max_ref is None:
        return ValueStatus.NORMAL, "Observed value reported without reference limit flags"

    # Critical thresholds check
    tn = test_name.lower()
    if "glucose" in tn and (value > 350.0 or value < 50.0):
        return ValueStatus.CRITICAL, f"CRITICAL VALUE: Extreme glucose level ({value}) requires immediate medical review"
    if "potassium" in tn and (value > 6.0 or value < 2.8):
        return ValueStatus.CRITICAL, f"CRITICAL VALUE: Extreme serum potassium ({value}) posing cardiac arrhythmia risk"
    if "hemoglobin" in tn and value < 7.0:
        return ValueStatus.CRITICAL, f"CRITICAL VALUE: Severe anemia ({value} g/dL) warranting emergent transfusion evaluation"

    if min_ref is not None and value < min_ref:
        delta = round(min_ref - value, 2)
        return ValueStatus.LOW, f"Below standard reference range (deficit of {delta})"

    if max_ref is not None and value > max_ref:
        delta = round(value - max_ref, 2)
        return ValueStatus.HIGH, f"Elevated above standard reference range (excess of {delta})"

    return ValueStatus.NORMAL, "Within expected biological reference interval"


# ==========================================
# 1. Laboratory Parser (Deterministic Rules)
# ==========================================
def extract_laboratory_data(text: str) -> LaboratoryRecord:
    parameters: List[LabParameter] = []
    lines = text.split("\n")

    # Common patterns for lab line items:
    # Hemoglobin ........ 11.2 g/dL (12.0 - 15.5)
    # Fasting Blood Sugar: 126 mg/dL [70 - 100]
    # Serum Creatinine    1.8    mg/dL    0.6 - 1.2
    for line in lines:
        line_clean = line.strip()
        if not line_clean or len(line_clean) < 5:
            continue

        for key, ref_info in STANDARD_LAB_RANGES.items():
            pattern = rf"(?i)\b({re.escape(key)})\b[\s.:\-_|]*([<>]?\s*\d+(?:\.\d+)?)\s*([a-zA-Z/%^0-9]+)?(?:\s*[\(\[]?([0-9.<>\s–\-to]+)[\]\)]?)?"
            match = re.search(pattern, line_clean)
            if match:
                test_raw_name = match.group(1).title()
                raw_val = match.group(2).replace(" ", "").replace("<", "").replace(">", "")
                detected_unit = match.group(3) or ref_info["unit"]
                raw_range = match.group(4) or f"{ref_info['min']} - {ref_info['max']}"

                try:
                    num_val = float(raw_val)
                    ref_min, ref_max = parse_reference_range(raw_range)
                    if ref_min is None and ref_max is None:
                        ref_min, ref_max = ref_info["min"], ref_info["max"]

                    status, interp = evaluate_value_status(num_val, ref_min, ref_max, key)

                    # Avoid duplicate test additions from multi-line text
                    if not any(p.test_name.lower() == test_raw_name.lower() for p in parameters):
                        parameters.append(LabParameter(
                            test_name=test_raw_name,
                            value=num_val,
                            unit=detected_unit,
                            reference_range=f"{ref_min} - {ref_max} {detected_unit}",
                            reference_min=ref_min,
                            reference_max=ref_max,
                            status=status,
                            interpretation=interp
                        ))
                except ValueError:
                    continue

    abnormal_count = sum(1 for p in parameters if p.status in [ValueStatus.LOW, ValueStatus.HIGH, ValueStatus.CRITICAL])

    # Extract patient and date metadata
    p_name = _extract_patient_name(text)
    p_id = _extract_patient_id(text)
    c_date = _extract_date(text)

    return LaboratoryRecord(
        patient_name=p_name,
        patient_id=p_id,
        collection_date=c_date,
        parameters=parameters,
        abnormal_count=abnormal_count,
        clinical_notes=f"Processed {len(parameters)} test parameter(s) with {abnormal_count} abnormal finding(s)."
    )


# ==========================================
# 2. Prescription Parser (Deterministic Rules)
# ==========================================
def extract_prescription_data(text: str) -> PrescriptionRecord:
    medications: List[MedicationItem] = []
    lines = text.split("\n")

    # Drug matching regex
    for drug_name, indication in MEDICATION_INDICATIONS.items():
        # Match drug name followed by possible dosage, frequency, and duration
        pattern = rf"(?i)\b({re.escape(drug_name)})\b(?:\s+(\d+\s*(?:mg|mcg|ml|g)))?(?:.*?([0-9]-[0-9]-[0-9]|OD|BD|TDS|QID|once\s+daily|twice\s+daily|stat|prn))?(?:.*?(?:for\s+)?(\d+\s*(?:days?|weeks?|months?)))?"
        for line in lines:
            m = re.search(pattern, line)
            if m:
                matched_drug = m.group(1).title()
                dosage = m.group(2) or "Standard dose"
                frequency = m.group(3) or "As directed by physician"
                duration = m.group(4) or "Course duration as indicated"

                # Check route and instruction
                route = "Oral"
                if "inj" in line.lower() or "injection" in line.lower():
                    route = "Intravenous / IM"
                elif "drop" in line.lower():
                    route = "Ophthalmic / Otic"
                elif "oint" in line.lower() or "cream" in line.lower():
                    route = "Topical"

                instruction = "Take after food with plenty of water"
                if "before" in line.lower() or "empty stomach" in line.lower() or "ac" in line.lower():
                    instruction = "Take 30 minutes before meal on empty stomach"
                elif "hs" in line.lower() or "bedtime" in line.lower():
                    instruction = "Take at bedtime"

                if not any(med.drug_name.lower() == matched_drug.lower() for med in medications):
                    medications.append(MedicationItem(
                        drug_name=matched_drug,
                        dosage=dosage,
                        frequency=frequency,
                        duration=duration,
                        route=route,
                        instructions=instruction,
                        possible_indication=indication
                    ))

    # Detect symptoms mentioned
    symptoms = []
    symptom_keywords = [
        "fever", "cough", "chest pain", "shortness of breath", "dyspnea",
        "headache", "hypertension", "nausea", "vomiting", "abdominal pain",
        "fatigue", "body ache", "joint pain", "sore throat", "dizziness"
    ]
    text_lower = text.lower()
    for s in symptom_keywords:
        if s in text_lower:
            symptoms.append(s.title())

    # Generate indication summary
    if medications:
        indications_list = list(set([m.possible_indication for m in medications if m.possible_indication]))
        summary_str = f"Prescribed regimen covers: {'; '.join(indications_list)}."
    else:
        summary_str = "No specific pharmacotherapeutic indication recognized from standard formulary."

    return PrescriptionRecord(
        doctor_name=_extract_doctor_name(text),
        prescription_date=_extract_date(text),
        patient_name=_extract_patient_name(text),
        patient_id=_extract_patient_id(text),
        symptoms=symptoms,
        medications=medications,
        clinical_indication_summary=summary_str
    )


# ==========================================
# 3. Radiology Parser (Deterministic Rules)
# ==========================================
def extract_radiology_data(text: str) -> RadiologyRecord:
    text_lower = text.lower()
    
    # Modality detection
    modality = "Diagnostic Radiography (X-Ray)"
    body_part = "Chest / Thorax"
    if "ct" in text_lower or "computed tomography" in text_lower:
        modality = "Computed Tomography (CT)"
    elif "mri" in text_lower or "magnetic resonance" in text_lower:
        modality = "Magnetic Resonance Imaging (MRI)"
    elif "ultrasound" in text_lower or "usg" in text_lower or "sonography" in text_lower:
        modality = "Ultrasonography (USG)"

    if "brain" in text_lower or "head" in text_lower:
        body_part = "Brain / Head"
    elif "abdomen" in text_lower or "pelvis" in text_lower:
        body_part = "Abdomen & Pelvis"
    elif "spine" in text_lower or "lumbar" in text_lower or "cervical" in text_lower:
        body_part = "Spine"
    elif "knee" in text_lower or "extremity" in text_lower:
        body_part = "Extremity / Joint"

    # Extract Findings
    findings = []
    findings_match = re.search(r"(?i)findings\s*:(.*?)(?:impression|conclusion|signature|\Z)", text, re.DOTALL)
    if findings_match:
        raw_f = findings_match.group(1).strip()
        lines = [l.strip("-* \t") for l in raw_f.split("\n") if len(l.strip()) > 8]
        findings = lines[:10]
    else:
        # Fallback sentence extraction
        for sentence in re.split(r"[.\n]", text):
            s = sentence.strip()
            if any(term in s.lower() for term in ["lung", "cardiac", "consolidation", "fracture", "soft tissue", "effusion", "clear", "normal"]):
                findings.append(s)

    # Extract Impression
    impression = "No acute diagnostic abnormality identified."
    imp_match = re.search(r"(?i)(?:impression|conclusion|opinion)\s*:(.*?)(?:dr\.|signature|physician|\Z)", text, re.DOTALL)
    if imp_match:
        impression = imp_match.group(1).strip().replace("\n", " ")
        if len(impression) > 300:
            impression = impression[:300] + "..."

    # Urgency tier
    urgency = "Routine"
    if any(u in text_lower for u in ["urgent", "stat", "pneumothorax", "hemorrhage", "infarction", "fracture", "critical"]):
        urgency = "Urgent / Emergency"

    return RadiologyRecord(
        modality=modality,
        body_part=body_part,
        examination_date=_extract_date(text),
        findings=findings,
        impression=impression,
        urgency_tier=urgency
    )


# ==========================================
# 4. Discharge Summary Parser
# ==========================================
def extract_discharge_data(text: str) -> DischargeSummaryRecord:
    text_lower = text.lower()
    
    # Primary Diagnosis
    primary_dx = "Acute clinical condition requiring inpatient observation"
    dx_match = re.search(r"(?i)(?:primary\s+diagnosis|discharge\s+diagnosis|final\s+diagnosis)\s*:(.*?)(?:\n\n|secondary|\Z)", text)
    if dx_match:
        primary_dx = dx_match.group(1).strip()

    # Hospital course
    course = "Patient completed uneventful diagnostic and therapeutic course with clinical stability."
    course_match = re.search(r"(?i)(?:hospital\s+course|clinical\s+course|summary\s+of\s+stay)\s*:(.*?)(?:\n\n|discharge\s+med|\Z)", text, re.DOTALL)
    if course_match:
        course = course_match.group(1).strip()[:500]

    # Discharge medications
    meds = []
    meds_match = re.search(r"(?i)(?:discharge\s+medications|medications\s+on\s+discharge)\s*:(.*?)(?:\n\n|follow|instructions|\Z)", text, re.DOTALL)
    if meds_match:
        raw_meds = meds_match.group(1).strip()
        meds = [m.strip("-* \t") for m in raw_meds.split("\n") if len(m.strip()) > 3]

    return DischargeSummaryRecord(
        admission_date=_extract_date(text, "admission"),
        discharge_date=_extract_date(text, "discharge"),
        primary_diagnosis=primary_dx,
        hospital_course=course,
        discharge_condition="Stable & Afebrile",
        discharge_medications=meds[:8],
        follow_up_instructions="Return for clinic review in 7 to 10 days or immediately if symptoms recur."
    )


# ==========================================
# Helper Metadata Extractors
# ==========================================
def _extract_patient_name(text: str) -> str:
    m = re.search(r"(?i)(?:patient\s*name|name)\s*[:\-_]\s*([a-zA-Z\s]{3,30})", text)
    if m:
        name = m.group(1).strip()
        # Avoid false positives like "Age", "Gender"
        if not any(w in name.lower() for w in ["age", "male", "female", "date", "hospital"]):
            return name.title()
    return "John Doe"

def _extract_patient_id(text: str) -> str:
    m = re.search(r"(?i)(?:patient\s*id|uhid|mrn|id\s*no)\s*[:\-_#]?\s*([a-zA-Z0-9\-]{4,15})", text)
    if m:
        return m.group(1).strip().upper()
    return "PAT-001"

def _extract_doctor_name(text: str) -> str:
    m = re.search(r"(?i)(?:dr\.|doctor|physician)\s*[:\-_]?\s*([a-zA-Z\s.]{3,30})", text)
    if m:
        return f"Dr. {m.group(1).strip().title()}"
    return "Dr. Sarah Jenkins, MD"

def _extract_date(text: str, context: str = "") -> Optional[str]:
    pattern = rf"(?i)(?:{context}.*?)?(\d{{1,2}}[\/\-\.]\d{{1,2}}[\/\-\.]\d{{2,4}}|\d{{4}}[\/\-\.]\d{{1,2}}[\/\-\.]\d{{1,2}})"
    m = re.search(pattern, text)
    if m:
        return m.group(1).strip()
    return "2026-03-15"
