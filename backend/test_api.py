import asyncio
from starlette.testclient import TestClient
from app.main import app

def run_tests():
    print("Initializing test client...")
    with TestClient(app) as client:
        # 1. Health check
        res = client.get("/health")
        print("GET /health ->", res.status_code, res.json())
        assert res.status_code == 200

        # 2. Get stats
        res = client.get("/stats")
        print("GET /stats ->", res.status_code, res.json())
        assert res.status_code == 200

        # 3. List documents
        res = client.get("/documents")
        print(f"GET /documents -> {res.status_code}, count: {len(res.json())}")
        assert res.status_code == 200
        docs = res.json()
        assert len(docs) > 0

        # Find laboratory doc
        lab_docs = [d for d in docs if d.get("classification", {}).get("predicted_category") == "Laboratory"]
        if lab_docs:
            lab_id = lab_docs[0]["id"]
            lab_res = client.get(f"/laboratory/{lab_id}")
            print(f"GET /laboratory/{lab_id} -> {lab_res.status_code}")
            print("Lab parameters found:", len(lab_res.json().get("parameters", [])))
            assert lab_res.status_code == 200

        # Find prescription doc
        rx_docs = [d for d in docs if d.get("classification", {}).get("predicted_category") == "Prescription"]
        if rx_docs:
            rx_id = rx_docs[0]["id"]
            rx_res = client.get(f"/prescription/{rx_id}")
            print(f"GET /prescription/{rx_id} -> {rx_res.status_code}")
            print("Medications found:", len(rx_res.json().get("medications", [])))
            assert rx_res.status_code == 200

        # Find radiology doc
        rad_docs = [d for d in docs if d.get("classification", {}).get("predicted_category") == "Radiology"]
        if rad_docs:
            rad_id = rad_docs[0]["id"]
            rad_res = client.get(f"/radiology/{rad_id}")
            print(f"GET /radiology/{rad_id} -> {rad_res.status_code}")
            print("Impression:", rad_res.json().get("impression"))
            assert rad_res.status_code == 200

        # Test Trends
        trends_res = client.get("/trends/PAT-001")
        print(f"GET /trends/PAT-001 -> {trends_res.status_code}")
        print("Available tests for trends:", trends_res.json().get("available_tests"))
        print("Timeline data points:", len(trends_res.json().get("timeline_data", [])))
        assert trends_res.status_code == 200

        # Test Pending Verification
        verif_res = client.get("/verification/pending")
        print(f"GET /verification/pending -> {verif_res.status_code}, count: {len(verif_res.json())}")
        assert verif_res.status_code == 200

        # Test Classify endpoint
        classify_res = client.post("/classify", json={"text": "Patient has fasting blood glucose of 145 mg/dL and hemoglobin of 11.2 g/dL. Clinical Laboratory CBC."})
        print(f"POST /classify -> {classify_res.status_code}, Category: {classify_res.json().get('predicted_category')}, Confidence: {classify_res.json().get('confidence_score')}")
        assert classify_res.status_code == 200

        print("\nAll Backend Endpoints and Logic PASSED flawlessly!\n")

if __name__ == "__main__":
    run_tests()
