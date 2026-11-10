import logging
from typing import Dict, List, Any
from app.database.mongodb import db

logger = logging.getLogger("hospital_doc_ai.trends")

async def generate_patient_lab_trends(patient_id: str) -> Dict[str, Any]:
    """
    Queries past lab results for a patient and compiles chronological metrics
    formatted directly for interactive Recharts visualizations.
    """
    lab_docs = await db.get_patient_lab_history(patient_id)

    if not lab_docs:
        # Provide sample baseline for empty patients
        return {
            "patient_id": patient_id,
            "patient_name": "Unknown",
            "available_tests": [],
            "timeline_data": [],
            "test_metadata": {}
        }

    # Extract patient name from first doc
    patient_name = lab_docs[0].get("patient_name", "Unknown")

    # Map dates to test values
    timeline_dict: Dict[str, Dict[str, Any]] = {}
    test_names_set = set()
    test_meta_dict = {}

    for doc in lab_docs:
        raw_date = doc.get("parsed_data", {}).get("collection_date") or doc.get("upload_timestamp", "")[:10]
        params = doc.get("parsed_data", {}).get("parameters", [])

        if raw_date not in timeline_dict:
            timeline_dict[raw_date] = {"date": raw_date}

        for p in params:
            t_name = p.get("test_name")
            val = p.get("value")
            if t_name and isinstance(val, (int, float)):
                timeline_dict[raw_date][t_name] = val
                test_names_set.add(t_name)

                if t_name not in test_meta_dict:
                    test_meta_dict[t_name] = {
                        "unit": p.get("unit", ""),
                        "ref_min": p.get("reference_min"),
                        "ref_max": p.get("reference_max"),
                        "reference_range": p.get("reference_range", "")
                    }

    # Sort timeline by date
    sorted_timeline = [timeline_dict[k] for k in sorted(timeline_dict.keys())]

    # Calculate trends (Improving, Increasing, Decreasing, Stable)
    for t_name, meta in test_meta_dict.items():
        vals = [point[t_name] for point in sorted_timeline if t_name in point]
        if len(vals) >= 2:
            first_val, last_val = vals[0], vals[-1]
            diff = round(last_val - first_val, 2)
            if abs(diff) < 0.05:
                meta["trend_direction"] = "Stable"
            elif diff > 0:
                meta["trend_direction"] = f"+{diff} (Increasing)"
            else:
                meta["trend_direction"] = f"{diff} (Decreasing)"
        else:
            meta["trend_direction"] = "Baseline"

    return {
        "patient_id": patient_id,
        "patient_name": patient_name,
        "available_tests": sorted(list(test_names_set)),
        "timeline_data": sorted_timeline,
        "test_metadata": test_meta_dict,
        "records_count": len(lab_docs)
    }
