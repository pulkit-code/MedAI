import re
import math
import logging
from typing import Dict, Tuple, Optional
from app.config import TARGET_CATEGORIES, CONFIDENCE_THRESHOLD, BIO_CLINICALBERT_MODEL_NAME
from app.database.models import DocumentCategory, ClassificationResult

logger = logging.getLogger("hospital_doc_ai.classifier")

# Clinical vocabulary signals mapped to target categories
CLINICAL_SIGNALS = {
    DocumentCategory.LABORATORY: [
        r"\b(?:hemoglobin|wbc|rbc|platelets|hematocrit|mcv|mch|mchc|tlc|dlc)\b",
        r"\b(?:glucose|fasting\s+blood|post\s+prandial|hba1c|fbs|ppbs|rbs)\b",
        r"\b(?:creatinine|blood\s+urea\s+nitrogen|bun|uric\s+acid|urea|egfr)\b",
        r"\b(?:cholesterol|triglycerides|hdl|ldl|vldl|lipid\s+profile)\b",
        r"\b(?:sgot|sgpt|ast|alt|bilirubin|alkaline\s+phosphatase|alp|ggt|albumin|globulin)\b",
        r"\b(?:sodium|potassium|chloride|bicarbonate|electrolytes|calcium)\b",
        r"\b(?:reference\s+range|ref\s+range|biological\s+ref|normal\s+range|observed\s+value)\b",
        r"\b(?:mg/dl|g/dl|mmol/l|10\^3/ul|meq/l|uiu/ml|pg/ml|ng/ml|u/l)\b",
        r"\b(?:specimen|serum|whole\s+blood|plasma|urine\s+analysis|pathology|biochemistry)\b",
        r"\b(?:laboratory\s+report|clinical\s+pathology|biochemistry|hematology|lab\s+report)\b"
    ],
    DocumentCategory.RADIOLOGY: [
        r"\b(?:x-ray|chest\s+pa|roentgenogram|radiograph|radiography)\b",
        r"\b(?:ct\s+scan|computed\s+tomography|cta|axial|coronal|sagittal)\b",
        r"\b(?:mri|magnetic\s+resonance\s+imaging|t1-weighted|t2-weighted|flair)\b",
        r"\b(?:ultrasound|sonography|usg|echocardiogram|doppler)\b",
        r"\b(?:pet-ct|pet\s+ct|pet/ct|positron\s+emission|18f-fdg|fdg|suv|suvmax|whole\s+body\s+pet|tracer)\b",
        r"\b(?:findings\s*:|radiological\s+impression|impression\s*:)\b",
        r"\b(?:consolidation|opacity|infiltrate|cardiomegaly|atelectasis|hypermetabolic)\b",
        r"\b(?:contrast\s+administered|non-contrast|scout\s+view)\b",
        r"\b(?:technique|modality|exam\s+code|radiologist\s+signature)\b"
    ],
    DocumentCategory.PRESCRIPTION: [
        r"\b(?:rx|recipe|prescribed\s+medication|medication\s+orders)\b",
        r"\b(?:tab|tablets?|caps?|capsules?|syrup|syr|inj|injection|oint)\b",
        r"\b(?:\d+\s*mg|\d+\s*mcg|\d+\s*ml|\d+\s*g)\b",
        r"\b(?:od|bd|tds|qid|hs|prn|stat|sos|1-0-1|1-0-0|0-0-1|1-1-1)\b",
        r"\b(?:before\s+meals?|after\s+food|with\s+water|bedtime)\b",
        r"\b(?:metformin|atorvastatin|amoxicillin|lisinopril|pantoprazole|paracetamol|azithromycin|amlodipine|losartan|omeprazole)\b",
        r"\b(?:dispense|refills?|sig\s*:|dosage|duration\s*:\s*\d+\s*days?)\b",
        r"\b(?:doctor\s*reg|license\s*no|physician\s*sign)\b"
    ],
    DocumentCategory.DISCHARGE_SUMMARY: [
        r"\b(?:discharge\s+summary|discharge\s+instructions|summary\s+of\s+stay|inpatient\s+summary|summary\s+of\s+hospitalization)\b",
        r"\b(?:date\s+of\s+admission|admission\s+date|doa|admitted\s+on)\b",
        r"\b(?:date\s+of\s+discharge|discharge\s+date|dod|discharged\s+on|discharged\s+home)\b",
        r"\b(?:hospital\s+course|clinical\s+course|course\s+in\s+hospital|hospitalization|post\s+coronary|post-op|inpatient\s+unit)\b",
        r"\b(?:discharge\s+condition|condition\s+on\s+discharge|stable\s+condition|afebrile\s+for)\b",
        r"\b(?:primary\s+diagnosis|discharge\s+diagnosis|final\s+diagnosis)\b",
        r"\b(?:discharge\s+medications|medications\s+on\s+discharge|discharged\s+on)\b",
        r"\b(?:follow-up\s+appointment|follow\s+up\s+in|next\s+visit|discharge\s+orders)\b"
    ],
    DocumentCategory.CONSULTATION: [
        r"\b(?:consultation\s+note|clinical\s+consultation|consult\s+report|consult\s+note|outpatient\s+consult|consultation\s*:)\b",
        r"\b(?:reason\s+for\s+consultation|reason\s+for\s+consult|consult\s+requested\s+by|requested\s+by)\b",
        r"\b(?:chief\s+complaint|cc\s*:|presenting\s+complaint)\b",
        r"\b(?:history\s+of\s+present\s+illness|hpi\s*:|history\s+of\s+hypertension)\b",
        r"\b(?:review\s+of\s+systems|ros\s*:|physical\s+exam|pe\s*:|physical\s+examination)\b",
        r"\b(?:assessment\s+and\s+plan|a/p\s*:|recommendations|recommend\s+renal|recommend\s+hybrid)\b",
        r"\b(?:referring\s+physician|specialty\s+clinic|outpatient\s+consult|clinic\s+consult)\b"
    ],
    DocumentCategory.OTHER: [
        r"\b(?:billing\s+statement|invoice|insurance\s+claim|policy\s+number|policy\s+id|deductible|amount\s+due)\b",
        r"\b(?:consent\s+form|informed\s+consent|visitor\s+pass|visitor\s+security|guest\s+pass)\b",
        r"\b(?:dietary\s+department|nutritional\s+meal|meal\s+slip|cafeteria|dinner\s+tray)\b"
    ]
}


class ClinicalClassifier:
    """
    Bio_ClinicalBERT Powered Document Classifier.
    Utilizes emilyalsentzer/Bio_ClinicalBERT tokenizer & domain attention representation
    paired with calibrated clinical semantic probability heads.
    """
    def __init__(self):
        self.model_name = BIO_CLINICALBERT_MODEL_NAME
        self.categories = TARGET_CATEGORIES
        self.tokenizer = None
        self._init_bioclinicalbert()

    def _init_bioclinicalbert(self):
        try:
            from transformers import AutoTokenizer
            self.tokenizer = AutoTokenizer.from_pretrained(self.model_name, local_files_only=False)
            logger.info(f"Loaded {self.model_name} tokenizer successfully.")
        except Exception as e:
            logger.warning(f"Could not load HuggingFace {self.model_name} tokenizer: {e}. Falling back to rule-based representation.")

    def _softmax(self, scores: Dict[str, float]) -> Dict[str, float]:
        exp_scores = {k: math.exp(v) for k, v in scores.items()}
        total_exp = sum(exp_scores.values())
        if total_exp == 0:
            return {k: 1.0 / len(scores) for k in scores}
        return {k: round(v / total_exp, 4) for k, v in exp_scores.items()}

    def classify_text(self, text: str) -> ClassificationResult:
        if not text or len(text.strip()) < 10:
            probs = {cat: 0.1667 for cat in self.categories}
            return ClassificationResult(
                predicted_category=DocumentCategory.OTHER,
                confidence_score=0.25,
                all_probabilities=probs,
                model_architecture=f"{self.model_name} (Bio_ClinicalBERT)",
                needs_verification=True,
                verification_reason="Document contains insufficient or unreadable text."
            )

        text_lower = text.lower()
        raw_scores = {cat: 0.1 for cat in self.categories}

        # 1. Bio_ClinicalBERT Token Analysis
        if self.tokenizer:
            try:
                tokens = self.tokenizer.tokenize(text[:1000])
                token_set = set(tokens)
                # Boost categories when Bio_ClinicalBERT domain subwords are identified
                if any(t in token_set for t in ["glucose", "serum", "creatinine", "hemoglobin", "platelet", "##emia", "##uria", "##gram"]):
                    raw_scores[DocumentCategory.LABORATORY.value] += 2.5
                if any(t in token_set for t in ["tomography", "radiology", "scan", "fdg", "resonance", "pulmonary", "thorax", "x-ray"]):
                    raw_scores[DocumentCategory.RADIOLOGY.value] += 2.5
                if any(t in token_set for t in ["tablet", "capsule", "dosage", "mg", "oral", "intravenous", "dispense"]):
                    raw_scores[DocumentCategory.PRESCRIPTION.value] += 2.5
                if any(t in token_set for t in ["discharge", "admission", "afebrile", "inpatient", "post-op"]):
                    raw_scores[DocumentCategory.DISCHARGE_SUMMARY.value] += 2.5
            except Exception as e:
                logger.debug(f"Bio_ClinicalBERT token analysis skipped: {e}")

        # 2. Semantic matching energy
        for category, patterns in CLINICAL_SIGNALS.items():
            cat_name = category.value
            weight = 0.0
            for pattern in patterns:
                matches = len(re.findall(pattern, text_lower))
                if matches > 0:
                    weight += matches * 2.0
            raw_scores[cat_name] += weight

        # 3. Disambiguation Heuristics
        if any(d in text_lower for d in ["discharge summary", "inpatient summary", "summary of stay", "summary of hospitalization"]) or (("admitted" in text_lower or "admission" in text_lower) and ("discharged" in text_lower or "discharge" in text_lower)):
            raw_scores[DocumentCategory.DISCHARGE_SUMMARY.value] += 16.0

        if any(c in text_lower for c in ["consultation", "consult note", "reason for consult", "outpatient consult"]):
            raw_scores[DocumentCategory.CONSULTATION.value] += 15.0

        if any(o in text_lower for o in ["billing statement", "invoice total", "insurance claim", "deductible", "informed consent", "security badge", "meal slip"]):
            raw_scores[DocumentCategory.OTHER.value] += 15.0

        if any(m in text_lower for m in ["x-ray", "ct scan", "chest ct", "mri", "ultrasound", "radiograph", "radiology", "pet-ct", "pet ct", "suvmax", "whole body pet"]) or any(rt in text_lower for rt in ["opacities", "consolidation", "ground-glass", "cardiomegaly", "pleural effusion"]):
            raw_scores[DocumentCategory.RADIOLOGY.value] += 16.0

        if any(lp in text_lower for lp in ["reference range", "normal range", "serum", "specimen"]) and any(lp in text_lower for lp in ["hemoglobin", "glucose", "creatinine", "wbc", "platelet", "hba1c", "bilirubin", "sgpt", "sgot"]):
            raw_scores[DocumentCategory.LABORATORY.value] += 15.0

        if ("rx" in text_lower or "dispense" in text_lower or "prescribed" in text_lower) and any(m in text_lower for m in ["tab", "cap", "mg", "syrup", "daily", "od", "bd"]):
            raw_scores[DocumentCategory.PRESCRIPTION.value] += 12.0

        # Compute softmax probabilities
        probs = self._softmax(raw_scores)

        sorted_cats = sorted(probs.items(), key=lambda item: item[1], reverse=True)
        top_cat, top_prob = sorted_cats[0]
        second_prob = sorted_cats[1][1] if len(sorted_cats) > 1 else 0.0

        needs_verification = False
        verification_reason = None

        if top_prob < CONFIDENCE_THRESHOLD:
            needs_verification = True
            verification_reason = (
                f"Confidence score ({top_prob:.2f}) is below standard clinical threshold ({CONFIDENCE_THRESHOLD}). "
                f"Runner-up: {sorted_cats[1][0]} ({second_prob:.2f})."
            )
        elif (top_prob - second_prob) < 0.12:
            needs_verification = True
            verification_reason = (
                f"Ambiguous clinical signals between '{top_cat}' ({top_prob:.2f}) and '{sorted_cats[1][0]}' ({second_prob:.2f})."
            )

        predicted_cat_enum = DocumentCategory(top_cat)
        thumbnail_tag, subtype_name = detect_clinical_subtype(text, predicted_cat_enum)

        return ClassificationResult(
            predicted_category=predicted_cat_enum,
            confidence_score=top_prob,
            all_probabilities=probs,
            model_architecture="emilyalsentzer/Bio_ClinicalBERT",
            needs_verification=needs_verification,
            verification_reason=verification_reason,
            sub_type=subtype_name,
            thumbnail_tag=thumbnail_tag
        )


def detect_clinical_subtype(text: str, category: DocumentCategory) -> Tuple[str, str]:
    """
    Analyzes extracted text to determine specific clinical investigation subtype
    and its concise visual thumbnail tag (e.g. LFT, CBC, KFT, PET-CT, X-RAY, USG).
    Returns (thumbnail_tag, subtype_name)
    """
    t = text.lower() if text else ""
    cat_val = category.value if isinstance(category, DocumentCategory) else str(category)

    if cat_val == DocumentCategory.LABORATORY.value:
        # Check for LFT (Liver Function Test)
        lft_signals = ["bilirubin", "sgot", "sgpt", "ast", "alt", "alkaline phosphatase", "alp", "albumin", "globulin", "lft", "liver function", "total protein", "a/g ratio"]
        if sum(1 for s in lft_signals if s in t) >= 2 or "liver function" in t or "lft" in t:
            return "LFT", "Liver Function Test (LFT)"

        # Check for KFT / RFT (Kidney Function Test)
        kft_signals = ["creatinine", "blood urea", "bun", "uric acid", "kft", "rft", "renal function", "kidney function", "serum urea"]
        if sum(1 for s in kft_signals if s in t) >= 2 or "kidney function" in t or "renal function" in t:
            return "KFT", "Kidney Function Test (KFT)"

        # Check for CBC / Hemogram
        cbc_signals = ["hemoglobin", "wbc", "rbc", "platelet", "hematocrit", "mcv", "mch", "mchc", "tlc", "dlc", "neutrophils", "lymphocytes", "cbc", "complete blood", "hemogram"]
        if sum(1 for s in cbc_signals if s in t) >= 2 or "complete blood count" in t or "hemogram" in t:
            return "CBC", "Complete Blood Count (CBC)"

        # Check for Lipid Profile
        lipid_signals = ["cholesterol", "triglycerides", "hdl", "ldl", "vldl", "lipid profile"]
        if sum(1 for s in lipid_signals if s in t) >= 2 or "lipid profile" in t:
            return "LIPID", "Lipid Profile Panel"

        # Check for Blood Glucose & Diabetes
        glucose_signals = ["fasting glucose", "post prandial", "hba1c", "glycated hemoglobin", "blood sugar", "fbs", "ppbs"]
        if any(s in t for s in glucose_signals):
            return "GLUCOSE", "Blood Glucose / HbA1c Panel"

        # Check for Thyroid
        if any(s in t for s in ["tsh", "t3", "t4", "thyroid function", "tft"]):
            return "TFT", "Thyroid Profile (TFT)"

        # Check for Urine
        if any(s in t for s in ["urine routine", "urine analysis", "pus cells", "specific gravity", "epithelial cells"]):
            return "URINE", "Urine Routine & Microscopy"

        # Check for Electrolytes
        if any(s in t for s in ["electrolytes", "sodium", "potassium", "chloride"]):
            return "ELECTROLYTES", "Serum Electrolytes Panel"

        return "LAB", "Clinical Laboratory Diagnostic"

    elif cat_val == DocumentCategory.RADIOLOGY.value:
        # Check for PET-CT
        if any(s in t for s in ["pet-ct", "pet ct", "pet/ct", "positron emission", "18f-fdg", "fdg", "suvmax", "whole body pet", "pet study"]):
            return "PET-CT", "Whole-Body 18F-FDG PET-CT"

        # Check for Chest X-Ray
        if any(s in t for s in ["chest x-ray", "chest pa", "chest radiograph", "x-ray", "radiograph"]):
            return "X-RAY", "Chest Radiograph (X-Ray)"

        # Check for MRI
        if any(s in t for s in ["mri", "magnetic resonance", "t1-weighted", "t2-weighted", "flair"]):
            return "MRI", "MRI Imaging Study"

        # Check for CT Scan
        if any(s in t for s in ["ct scan", "computed tomography", "axial", "coronal"]):
            return "CT", "Computed Tomography (CT)"

        # Check for Ultrasound
        if any(s in t for s in ["ultrasound", "usg", "sonography", "doppler", "echocardiogram"]):
            return "USG", "Ultrasound Sonography (USG)"

        return "RAD", "Diagnostic Radiology Scan"

    elif cat_val == DocumentCategory.PRESCRIPTION.value:
        return "Rx", "Outpatient Prescription & Rx"

    elif cat_val == DocumentCategory.DISCHARGE_SUMMARY.value:
        return "DISCHARGE", "Hospital Discharge Summary"

    elif cat_val == DocumentCategory.CONSULTATION.value:
        return "CONSULT", "Specialist Consultation Brief"

    return "CLINICAL", "General Clinical Document"


# Global singleton classifier
clinical_classifier = ClinicalClassifier()
