"""
One-time backfill script: adds thumbnail_tag and sub_type to existing documents
in db_store.json that were classified before the detect_clinical_subtype function was added.
"""
import sys
import json

sys.path.insert(0, r'C:\Users\Pulkit pal\OneDrive\Desktop\HospitalDocAI\backend')

from app.services.classifier import detect_clinical_subtype
from app.database.models import DocumentCategory

DB_PATH = r'C:\Users\Pulkit pal\OneDrive\Desktop\HospitalDocAI\backend\data\db_store.json'

with open(DB_PATH, 'r', encoding='utf-8') as f:
    data = json.load(f)

docs = data.get('documents', {})
updated = 0

for doc_id, doc in docs.items():
    clf = doc.get('classification') or {}
    cat_str = clf.get('predicted_category', 'Other')
    raw_text = doc.get('raw_text', '')

    # Only update if not already set
    if clf.get('thumbnail_tag') and clf.get('sub_type'):
        continue

    try:
        cat = DocumentCategory(cat_str)
        tag, subtype = detect_clinical_subtype(raw_text, cat)
        clf['thumbnail_tag'] = tag
        clf['sub_type'] = subtype
        doc['classification'] = clf
        doc['thumbnail_tag'] = tag
        doc['sub_type'] = subtype
        updated += 1
    except Exception as e:
        print(f"  Skipped {doc_id}: {e}")

with open(DB_PATH, 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print(f"Backfill complete. Updated {updated} of {len(docs)} documents.")
