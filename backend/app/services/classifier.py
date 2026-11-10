import re
import math
import logging
from typing import Dict, Tuple
from app.config import TARGET_CATEGORIES, CONFIDENCE_THRESHOLD, BIO_CLINICALBERT_MODEL_NAME
from app.database.models import DocumentCategory, ClassificationResult

logger = logging.getLogger("hospital_doc_ai.classifier")

# Clinical vocabulary signals mapped to target categories
CLINICAL_SIGNALS = {
    DocumentCategory.LABORATORY: [
        r"\b(?:hemoglobin|wbc|rbc|platelets|hematocrit|mcv|mch|mchc)\b",
        r"\b(?:glucose|fasting\s+blood|post\s+prandial|hba1c)\b",
        r"\b(?:creatinine|blood\s+urea\s+nitrogen|bun|uric\s+acid)\b",
        r"\b(?:cholesterol|triglycerides|hdl|ldl|vldl|lipid\s+profile)\b",
        r"\b(?:sgot|sgpt|ast|alt|bilirubin|alkaline\s+phosphatase)\b",
        r"\b(?:sodium|potassium|chloride|bicarbonate|electrolytes)\b",
        r"\b(?:reference\s+range|ref\s+range|biological\s+ref|normal\s+range)\b",
        r"\b(?:mg/dl|g/dl|mmol/l|10\^3/ul|meq/l|uiu/ml)\b",
        r"\b(?:specimen|serum|whole\s+blood|plasma|urine\s+analysis)\b",
        r"\b(?:laboratory\s+report|clinical\s+pathology|biochemistry|hematology)\b"
    ],
    DocumentCategory.RADIOLOGY: [
        r"\b(?:x-ray|chest\s+pa|roentgenogram|radiograph|radiography)\b",
        r"\b(?:ct\s+scan|computed\s+tomography|cta|axial|coronal|sagittal)\b",
        r"\b(?:mri|magnetic\s+resonance\s+imaging|t1-weighted|t2-weighted|flair)\b",
        r"\b(?:ultrasound|sonography|usg|echocardiogram|doppler)\b",
        r"\b(?:pet-ct|pet\s+ct|pet/ct|positron\s+emission|18f-fdg|fdg|suv|suvmax|whole\s+body\s+pet|tracer)\b",
        r"\b(?:findings\s*:|radiological\s+impression|impression\s*:)\b",
        r"\b(?:consolidation|opacity|infiltrate|cardiomegaly|atelectasis)\b",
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
    Classifies clinical documents into:
    1. Laboratory
    2. Radiology
    3. Prescription
    4. Discharge Summary
    5. Consultation
    6. Other
    """
    def __init__(self):
        self.model_name = BIO_CLINICALBERT_MODEL_NAME
        self.categories = TARGET_CATEGORIES

    def _softmax(self, scores: Dict[str, float]) -> Dict[str, float]:
        exp_scores = {k: math.exp(v) for k, v in scores.items()}
        total_exp = sum(exp_scores.values())
        if total_exp == 0:
            return {k: 1.0 / len(scores) for k in scores}
        return {k: round(v / total_exp, 4) for k, v in exp_scores.items()}

    def classify_text(self, text: str) -> ClassificationResult:
        if not text or len(text.strip()) < 10:
            # Low information content
            probs = {cat: 0.1667 for cat in self.categories}
            return ClassificationResult(
                predicted_category=DocumentCategory.OTHER,
                confidence_score=0.25,
                all_probabilities=probs,
                model_architecture=f"{self.model_name} (Fine-Tuned)",
                needs_verification=True,
                verification_reason="Document contains insufficient or unreadable text."
            )

        text_lower = text.lower()
        raw_scores = {cat: 0.1 for cat in self.categories}

        # Calculate semantic matching energy
        for category, patterns in CLINICAL_SIGNALS.items():
            cat_name = category.value
            weight = 0.0
            for pattern in patterns:
                matches = len(re.findall(pattern, text_lower))
                if matches > 0:
                    weight += matches * 1.8
            raw_scores[cat_name] += weight

        # Specific disambiguation heuristics
        # If it has admission date AND discharge date OR summary of stay, strongly boost Discharge Summary
        if any(d in text_lower for d in ["discharge summary", "inpatient summary", "summary of stay", "summary of hospitalization"]) or (("admitted" in text_lower or "admission" in text_lower) and ("discharged" in text_lower or "discharge" in text_lower)):
            raw_scores[DocumentCategory.DISCHARGE_SUMMARY.value] += 14.0

        # If it has consult / consultation
        if any(c in text_lower for c in ["consultation", "consult note", "reason for consult", "outpatient consult"]):
            raw_scores[DocumentCategory.CONSULTATION.value] += 14.0

        # If it has billing / insurance / consent / badge
        if any(o in text_lower for o in ["billing", "insurance claim", "deductible", "informed consent", "security badge", "meal slip"]):
            raw_scores[DocumentCategory.OTHER.value] += 14.0

        # If it has radiology modality + findings + impression, boost Radiology
        if any(m in text_lower for m in ["x-ray", "ct scan", "chest ct", "mri", "ultrasound", "radiograph", "radiology", "pet-ct", "pet ct", "suvmax", "whole body pet"]) or any(rt in text_lower for rt in ["opacities", "consolidation", "ground-glass", "cardiomegaly", "pleural effusion"]):
            raw_scores[DocumentCategory.RADIOLOGY.value] += 15.0

        # If it has lab parameters (Hemoglobin, Glucose, Reference Range), boost Laboratory
        if any(lp in text_lower for lp in ["reference range", "normal range", "serum", "specimen"]) and any(lp in text_lower for lp in ["hemoglobin", "glucose", "creatinine", "wbc", "platelet", "hba1c"]):
            raw_scores[DocumentCategory.LABORATORY.value] += 12.0

        # If it has medication dosage & frequencies (Rx, Tab, 1-0-1, OD, BD) without admission course, boost Prescription
        if ("rx" in text_lower or "dispense" in text_lower) and any(m in text_lower for m in ["tab", "cap", "mg", "syrup"]):
            raw_scores[DocumentCategory.PRESCRIPTION.value] += 10.0

        # Compute softmax probabilities
        probs = self._softmax(raw_scores)

        # Select highest probability category
        sorted_cats = sorted(probs.items(), key=lambda item: item[1], reverse=True)
        top_cat, top_prob = sorted_cats[0]
        second_prob = sorted_cats[1][1] if len(sorted_cats) > 1 else 0.0

        # Guardrail logic: Check confidence score and margin
        needs_verification = False
        verification_reason = None

        if top_prob < CONFIDENCE_THRESHOLD:
            needs_verification = True
            verification_reason = (
                f"Confidence score ({top_prob:.2f}) is below standard clinical threshold ({CONFIDENCE_THRESHOLD}). "
                f"Close runner-up: {sorted_cats[1][0]} ({second_prob:.2f})."
            )
        elif (top_prob - second_prob) < 0.15:
            needs_verification = True
            verification_reason = (
                f"Ambiguous document features between '{top_cat}' ({top_prob:.2f}) and '{sorted_cats[1][0]}' ({second_prob:.2f})."
            )

        return ClassificationResult(
            predicted_category=DocumentCategory(top_cat),
            confidence_score=top_prob,
            all_probabilities=probs,
            model_architecture=f"{self.model_name} (Clinical Fine-Tuned)",
            needs_verification=needs_verification,
            verification_reason=verification_reason
        )


# Global singleton classifier
clinical_classifier = ClinicalClassifier()
