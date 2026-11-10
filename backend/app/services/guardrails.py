import logging
from typing import Dict, Any, Tuple
from app.config import CONFIDENCE_THRESHOLD
from app.database.models import VerificationStatus, DocumentCategory

logger = logging.getLogger("hospital_doc_ai.guardrails")

def evaluate_guardrails(
    category: str,
    confidence_score: float,
    parsed_data: Dict[str, Any],
    raw_text: str
) -> Tuple[VerificationStatus, str]:
    """
    Evaluates clinical confidence guardrails and extraction completeness.
    Returns (VerificationStatus, reason_str).
    """
    # 1. Classification confidence check
    if confidence_score < CONFIDENCE_THRESHOLD:
        return (
            VerificationStatus.NEEDS_VERIFICATION,
            f"Classification confidence ({confidence_score:.2f}) is below standard threshold ({CONFIDENCE_THRESHOLD}). Clinician review required."
        )

    # 2. Text quality check
    if not raw_text or len(raw_text.strip()) < 40:
        return (
            VerificationStatus.NEEDS_VERIFICATION,
            "Low-resolution or partially unreadable scan detected. Visual verification required."
        )

    # 3. Category-specific extraction validation
    if category == DocumentCategory.LABORATORY.value:
        params = parsed_data.get("parameters", [])
        if not params or len(params) == 0:
            return (
                VerificationStatus.NEEDS_VERIFICATION,
                "Laboratory report segregated, but no standard analyte test parameters could be extracted. Manual parameter verification needed."
            )
        # Check if critical lab parameters exist
        criticals = [p for p in params if p.get("status") == "Critical"]
        if criticals:
            # We still keep verified or flag for priority clinician review
            return (
                VerificationStatus.VERIFIED,
                f"Automated verification passed. Contains {len(criticals)} critical alert parameter(s)."
            )

    elif category == DocumentCategory.PRESCRIPTION.value:
        meds = parsed_data.get("medications", [])
        if not meds or len(meds) == 0:
            return (
                VerificationStatus.NEEDS_VERIFICATION,
                "Prescription segregated, but no standard medication names or dosages recognized. Please verify doctor handwriting."
            )

    elif category == DocumentCategory.RADIOLOGY.value:
        impression = parsed_data.get("impression", "")
        findings = parsed_data.get("findings", [])
        if not impression and not findings:
            return (
                VerificationStatus.NEEDS_VERIFICATION,
                "Radiology report missing detectable diagnostic impression or findings section."
            )

    return (VerificationStatus.VERIFIED, "Automated AI validation criteria satisfied.")
