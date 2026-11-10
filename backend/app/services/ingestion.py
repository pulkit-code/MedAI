import os
import uuid
import logging
import re
from pathlib import Path
from typing import Dict, Any, Tuple, List, Optional
from PIL import Image
import io

from app.config import UPLOAD_DIR, PREVIEW_DIR
from app.database.models import ExtractionSource

logger = logging.getLogger("hospital_doc_ai.ingestion")

# Initialize RapidOCR engine once
_rapid_ocr_engine = None

def get_ocr_engine():
    global _rapid_ocr_engine
    if _rapid_ocr_engine is None:
        try:
            from rapidocr_onnxruntime import RapidOCR
            _rapid_ocr_engine = RapidOCR()
            logger.info("RapidOCR (ONNX) engine successfully initialized.")
        except Exception as e:
            logger.warning(f"Could not initialize RapidOCR: {e}")
            _rapid_ocr_engine = False
    return _rapid_ocr_engine if _rapid_ocr_engine is not False else None


def ocr_image_bytes(image_bytes: bytes) -> str:
    """Runs RapidOCR (with Tesseract fallback) on raw image bytes."""
    engine = get_ocr_engine()
    if engine:
        try:
            result, _ = engine(image_bytes)
            if result:
                lines = [item[1] for item in result if item and len(item) > 1]
                return "\n".join(lines).strip()
        except Exception as e:
            logger.warning(f"RapidOCR error: {e}")

    # Fallback to pytesseract
    try:
        import pytesseract
        img = Image.open(io.BytesIO(image_bytes))
        return pytesseract.image_to_string(img).strip()
    except Exception as e:
        logger.warning(f"Pytesseract fallback error: {e}")
        return ""


def extract_patient_heuristics(text: str) -> Dict[str, Any]:
    """Extracts detected patient name, age, gender, and UHID/Lab No from OCR text."""
    info: Dict[str, Any] = {}
    if not text:
        return info

    # Patient Name heuristics
    name_match = re.search(r"(?:Patient\s*Name|Pt\s*Name|Name)\s*[:\-]\s*([A-Za-z\s\.\_]+)", text, re.IGNORECASE)
    if name_match:
        candidate = name_match.group(1).split("\n")[0].strip()
        candidate = re.sub(r"\b(Dr|Mr|Mrs|Ms|Shri|Smt)\b\.?", "", candidate, flags=re.IGNORECASE).strip()
        if len(candidate) > 2 and len(candidate) < 40 and not any(k in candidate.lower() for k in ["lab", "age", "sex", "date"]):
            info["patient_name"] = candidate

    # Age / Gender heuristics
    age_sex_match = re.search(r"(?:Age\s*[/\\-]\s*Sex|Age\s*[/\\-]\s*Gender)\s*[:\-]\s*(\d{1,3})\s*(?:Y(?:rs?)?)?\s*[/\\-]\s*([MF])", text, re.IGNORECASE)
    if age_sex_match:
        try:
            info["patient_age"] = int(age_sex_match.group(1))
            info["patient_gender"] = age_sex_match.group(2).upper()
        except Exception:
            pass
    else:
        # Separate age match
        age_match = re.search(r"\b(\d{1,3})\s*(?:Y(?:rs?)?|Years?)\s*[/\\-]?\s*([MF])?\b", text, re.IGNORECASE)
        if age_match:
            try:
                a = int(age_match.group(1))
                if 0 < a < 115:
                    info["patient_age"] = a
                    if age_match.group(2):
                        info["patient_gender"] = age_match.group(2).upper()
            except Exception:
                pass

    # Lab No / UHID
    uhid_match = re.search(r"(?:Lab\s*No|UHID|CR\s*No|Patient\s*ID|Reg\s*No|MRN)\s*[:\-]\s*([A-Za-z0-9\-_]+)", text, re.IGNORECASE)
    if uhid_match:
        info["identifier"] = uhid_match.group(1).strip()

    return info


def extract_pages_batch(file_path: Path, preferred_engine: str = "auto") -> List[Dict[str, Any]]:
    """
    Extracts every page / image from a document as an individual record.
    Renders high-res PNG previews for each page, performs text extraction/OCR,
    and returns a structured list of pages ready for classification and segregation.
    """
    suffix = file_path.suffix.lower()
    pages_result: List[Dict[str, Any]] = []

    if suffix == ".pdf":
        try:
            import fitz  # PyMuPDF
            doc = fitz.open(file_path)
            total_pages = len(doc)
            logger.info(f"Processing PDF '{file_path.name}' with {total_pages} pages.")

            for page_idx in range(total_pages):
                page = doc[page_idx]
                page_id = str(uuid.uuid4())

                # Render high-resolution PNG image for this page
                pix = page.get_pixmap(dpi=150)
                png_bytes = pix.tobytes("png")
                page_preview_file = PREVIEW_DIR / f"{page_id}.png"
                with open(page_preview_file, "wb") as pf:
                    pf.write(png_bytes)

                # Extract text
                page_text = ""
                source = ExtractionSource.PYMUPDF

                if preferred_engine != "ocr_only":
                    native_text = page.get_text()
                    if native_text and len(native_text.strip()) > 35:
                        page_text = native_text.strip()
                        source = ExtractionSource.PYMUPDF

                # Fallback to OCR if page has minimal or no text
                if not page_text or len(page_text.strip()) <= 35:
                    logger.info(f"Page {page_idx + 1} has insufficient digital text. Running RapidOCR...")
                    ocr_text = ocr_image_bytes(png_bytes)
                    if ocr_text:
                        page_text = ocr_text
                        source = ExtractionSource.TESSERACT_OCR

                # Extract heuristics
                heuristics = extract_patient_heuristics(page_text)

                pages_result.append({
                    "page_id": page_id,
                    "page_number": page_idx + 1,
                    "total_pages": total_pages,
                    "raw_text": page_text,
                    "preview_image_path": str(page_preview_file),
                    "preview_filename": page_preview_file.name,
                    "png_bytes": png_bytes,
                    "extraction_source": source,
                    "patient_heuristics": heuristics,
                    "file_type": ".png"
                })

            doc.close()
            return pages_result
        except Exception as e:
            logger.error(f"Error extracting pages from PDF {file_path}: {e}")

    elif suffix in [".png", ".jpg", ".jpeg", ".tiff", ".bmp", ".webp"]:
        page_id = str(uuid.uuid4())
        try:
            with open(file_path, "rb") as f:
                img_bytes = f.read()
            page_preview_file = PREVIEW_DIR / f"{page_id}.png"
            with open(page_preview_file, "wb") as pf:
                pf.write(img_bytes)

            ocr_text = ocr_image_bytes(img_bytes)
            heuristics = extract_patient_heuristics(ocr_text)

            pages_result.append({
                "page_id": page_id,
                "page_number": 1,
                "total_pages": 1,
                "raw_text": ocr_text,
                "preview_image_path": str(page_preview_file),
                "preview_filename": page_preview_file.name,
                "png_bytes": img_bytes,
                "extraction_source": ExtractionSource.TESSERACT_OCR,
                "patient_heuristics": heuristics,
                "file_type": suffix
            })
            return pages_result
        except Exception as e:
            logger.error(f"Error extracting image {file_path}: {e}")

    elif suffix in [".txt", ".md", ".csv"]:
        page_id = str(uuid.uuid4())
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text_content = f.read()

            from app.services.preview import generate_clinical_letterhead_image
            preview_img = generate_clinical_letterhead_image(
                title=file_path.name,
                category="Clinical Document",
                patient_name="Patient",
                date_str="2026-11-10",
                body_text=text_content
            )
            page_preview_file = PREVIEW_DIR / f"{page_id}.png"
            preview_img.save(str(page_preview_file), format="PNG")

            with open(page_preview_file, "rb") as pf:
                png_bytes = pf.read()

            heuristics = extract_patient_heuristics(text_content)
            pages_result.append({
                "page_id": page_id,
                "page_number": 1,
                "total_pages": 1,
                "raw_text": text_content,
                "preview_image_path": str(page_preview_file),
                "preview_filename": page_preview_file.name,
                "png_bytes": png_bytes,
                "extraction_source": ExtractionSource.PYMUPDF,
                "patient_heuristics": heuristics,
                "file_type": suffix
            })
            return pages_result
        except Exception as e:
            logger.error(f"Error extracting text file {file_path}: {e}")

    return pages_result


def extract_text_from_file(file_path: Path, preferred_engine: str = "auto") -> Tuple[str, ExtractionSource, int]:
    """Single file wrapper backwards compatible with existing endpoints."""
    pages = extract_pages_batch(file_path, preferred_engine)
    if not pages:
        return "", ExtractionSource.PYMUPDF, 1
    full_text = "\n\n--- Page Break ---\n\n".join([p["raw_text"] for p in pages if p.get("raw_text")])
    primary_source = pages[0]["extraction_source"]
    return full_text, primary_source, len(pages)


async def save_and_extract_document(
    file_bytes: bytes,
    original_filename: str,
    preferred_engine: str = "auto"
) -> Dict[str, Any]:
    """Saves original uploaded file to storage and returns its path and extracted pages."""
    doc_id = str(uuid.uuid4())
    suffix = Path(original_filename).suffix.lower()
    saved_filename = f"{doc_id}_{original_filename}"
    file_path = UPLOAD_DIR / saved_filename

    # Save original to disk
    with open(file_path, "wb") as f:
        f.write(file_bytes)

    pages = extract_pages_batch(file_path, preferred_engine)
    full_text = "\n\n--- Page Break ---\n\n".join([p["raw_text"] for p in pages if p.get("raw_text")])
    primary_source = pages[0]["extraction_source"] if pages else ExtractionSource.PYMUPDF

    return {
        "document_id": doc_id,
        "saved_path": str(file_path),
        "filename": original_filename,
        "file_size_bytes": len(file_bytes),
        "file_type": suffix,
        "raw_text": full_text,
        "extraction_source": primary_source,
        "page_count": len(pages),
        "pages": pages
    }
