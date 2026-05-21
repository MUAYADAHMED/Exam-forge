#!/usr/bin/env python3
"""
OMR (Optical Mark Recognition) Engine v2.0
Standalone CLI tool for grading answer sheets using YOLO-based bubble detection
and classification with automatic model detection via QR codes.

Modes:
  1. Single model: --answer-key '...' --tf-count N --mcq-count M
  2. Auto-detect:   --detect-model --models-json '[...]' --exam-id '...'

Usage (single):
    python omr_engine.py --image sheet.jpg \
        --answer-key '{"1":"true","2":"false","11":"0","12":"1"}' \
        --tf-count 10 --mcq-count 20

Usage (auto-detect):
    python omr_engine.py --image sheet.jpg --detect-model \
        --models-json '[{"id":"abc","name":"نموذج 1","modelCode":"M1","tfCount":10,"mcqCount":20,"answerKey":{"1":"true",...}}]' \
        --exam-id "exam123"
"""

import argparse
import json
import os
import sys
import warnings

# ── Suppress ultralytics warnings ────────────────────────────────────────────
warnings.filterwarnings("ignore", category=UserWarning)
os.environ["YOLO_CONFIG_DIR"] = "/tmp/Ultralytics"

import cv2
import numpy as np
from ultralytics import YOLO
from sklearn.cluster import KMeans

# ── Model paths ──────────────────────────────────────────────────────────────
_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_DET_MODEL_PATH = os.path.join(_BASE_DIR, "upload", "detection_model.pt")
_CLS_MODEL_PATH = os.path.join(_BASE_DIR, "upload", "classification_model.pt")


def _load_models():
    """Lazy-load YOLO models (called once)."""
    if not hasattr(_load_models, "_det"):
        _load_models._det = YOLO(_DET_MODEL_PATH)
    if not hasattr(_load_models, "_cls"):
        _load_models._cls = YOLO(_CLS_MODEL_PATH)
    return _load_models._det, _load_models._cls


# ── IOU helper ───────────────────────────────────────────────────────────────
def _iou(box_a, box_b):
    """Intersection-over-Union for two [x1, y1, x2, y2] boxes."""
    xa = max(box_a[0], box_b[0])
    ya = max(box_a[1], box_b[1])
    xb = min(box_a[2], box_b[2])
    yb = min(box_a[3], box_b[3])
    inter = max(0, xb - xa + 1) * max(0, yb - ya + 1)
    area_a = (box_a[2] - box_a[0] + 1) * (box_a[3] - box_a[1] + 1)
    area_b = (box_b[2] - box_b[0] + 1) * (box_b[3] - box_b[1] + 1)
    union = area_a + area_b - inter
    return inter / float(union) if union else 0.0


# ── Format conversion helpers ────────────────────────────────────────────────
def _omr_tf_to_db(omr_value):
    """Convert OMR Arabic TF label to DB boolean string."""
    if omr_value == "صح":
        return "true"
    if omr_value == "خطأ":
        return "false"
    return None


def _omr_mcq_to_db(omr_value):
    """Convert OMR 1-based MCQ int to DB 0-based string index."""
    if omr_value is None:
        return None
    try:
        idx = int(omr_value) - 1
        if 0 <= idx <= 3:
            return str(idx)
    except (ValueError, TypeError):
        pass
    return None


def _db_mcq_to_omr(db_value):
    """Convert DB 0-based string index to OMR 1-based int."""
    if db_value is None:
        return None
    try:
        idx = int(db_value) + 1
        if 1 <= idx <= 4:
            return idx
    except (ValueError, TypeError):
        pass
    return None


def _normalize_answer(raw_value):
    """
    Normalize an answer key value to a comparable internal format.
    Returns a comparable value: "true"/"false" for TF, int 1-4 for MCQ.
    """
    if raw_value is None:
        return None

    # Already a string
    if isinstance(raw_value, str):
        low = raw_value.strip().lower()
        if low in ("true", "صح"):
            return "true"
        if low in ("false", "خطأ"):
            return "false"
        # Try MCQ 0-based string → 1-based int
        mcq = _db_mcq_to_omr(raw_value)
        if mcq is not None:
            return mcq
        # Maybe already 1-based as string
        try:
            v = int(raw_value)
            if 1 <= v <= 4:
                return v
        except ValueError:
            pass
        return raw_value

    # Numeric value
    try:
        v = int(raw_value)
        if 1 <= v <= 4:
            return v
        # Could be 0-based int → convert
        if 0 <= v <= 3:
            return v + 1
    except (ValueError, TypeError):
        pass

    return raw_value


# ── QR Code Detection ────────────────────────────────────────────────────────
def detect_qr_code(img_path):
    """
    Detect and decode QR codes from an answer sheet image.
    Tries both OpenCV QRCodeDetector and pyzbar as fallback.

    Returns:
        list of decoded QR data strings, or empty list if none found.
    """
    img = cv2.imread(img_path)
    if img is None:
        return []

    qr_results = []

    # Method 1: OpenCV QRCodeDetector
    try:
        detector = cv2.QRCodeDetector()
        data, pts, _ = detector.detectAndDecode(img)
        if data and pts is not None:
            qr_results.append(data)
        # Also try with a grayscale version
        if not qr_results:
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            data2, pts2, _ = detector.detectAndDecode(gray)
            if data2 and pts2 is not None:
                qr_results.append(data2)
    except Exception:
        pass

    # Method 2: pyzbar fallback
    if not qr_results:
        try:
            from pyzbar.pyzbar import decode as pyzbar_decode
            decoded = pyzbar_decode(img)
            for obj in decoded:
                d = obj.data.decode("utf-8", errors="ignore")
                if d and d not in qr_results:
                    qr_results.append(d)
        except Exception:
            pass

    return qr_results


def match_qr_to_model(qr_data_list, models):
    """
    Try to match detected QR code data to one of the provided models.

    models: list of dicts with keys: id, name, modelCode, examId

    Returns:
        matched model dict or None
    """
    for qr_data in qr_data_list:
        try:
            parsed = json.loads(qr_data)
        except (json.JSONDecodeError, TypeError):
            # Try matching as plain text model code
            for m in models:
                code = m.get("modelCode", "")
                if code and code in qr_data:
                    return m
            continue

        # QR contains JSON - match by various fields
        qr_model_code = parsed.get("t") or parsed.get("modelCode") or parsed.get("code") or ""
        qr_exam_id = parsed.get("e") or parsed.get("examId") or ""
        qr_seat = parsed.get("s") or parsed.get("seat") or ""

        for m in models:
            m_code = m.get("modelCode", "")
            m_id = m.get("id", "")
            m_exam = m.get("examId", "")

            # Match by model code
            if qr_model_code and m_code:
                # Normalize: M1 vs MODEL_01 etc.
                qr_norm = qr_model_code.upper().replace("MODEL_", "M").replace(" ", "")
                m_norm = m_code.upper().replace("MODEL_", "M").replace(" ", "")
                if qr_norm == m_norm:
                    return m
                # Also check if the QR code is a substring of model code or vice versa
                if qr_norm in m_norm or m_norm in qr_norm:
                    return m

            # Match by exam ID if present in QR
            if qr_exam_id and m_exam and qr_exam_id == m_exam:
                # If only one model for this exam, auto-select it
                same_exam = [x for x in models if x.get("examId") == qr_exam_id]
                if len(same_exam) == 1:
                    return same_exam[0]

            # Match by model ID if present in QR
            if parsed.get("modelId"):
                if parsed["modelId"] == m_id:
                    return m

    return None


# ── Core OMR processing ──────────────────────────────────────────────────────
def _detect_and_classify(img, det_model, cls_model):
    """
    Run bubble detection with manual NMS, then classify each bubble
    as filled / empty.  Returns a list of bubble dicts.
    """
    h, w = img.shape[:2]

    # 1. Detection
    results = det_model.predict(img, conf=0.15, verbose=False)
    raw_bubbles = []
    for result in results:
        for box in result.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0])
            conf = float(box.conf[0])
            raw_bubbles.append({"box": [x1, y1, x2, y2], "conf": conf})

    # Manual NMS
    raw_bubbles.sort(key=lambda b: b["conf"], reverse=True)
    filtered = []
    while raw_bubbles:
        best = raw_bubbles.pop(0)
        filtered.append(best)
        raw_bubbles = [b for b in raw_bubbles if _iou(best["box"], b["box"]) < 0.3]

    # 2. Classification
    bubbles = []
    for b in filtered:
        x1, y1, x2, y2 = b["box"]
        crop = img[y1:y2, x1:x2]
        if crop.size == 0:
            continue
        cls_res = cls_model.predict(crop, verbose=False)[0]
        label = cls_res.names[cls_res.probs.top1]
        bubbles.append({
            "box": [x1, y1, x2, y2],
            "x": (x1 + x2) / 2,
            "y": (y1 + y2) / 2,
            "filled": label == "filled",
        })

    return bubbles


def _group_into_columns(bubbles, w):
    """
    Cluster bubble x-centers into 3 columns (the sheet always has 3).
    Returns (col1, col2, col3) each sorted by y ascending.
    Columns are sorted right-to-left to match typical RTL sheet layout.
    """
    if len(bubbles) < 3:
        return [], [], []

    xs = np.array([b["x"] for b in bubbles]).reshape(-1, 1)
    kmeans = KMeans(n_clusters=3, n_init=10).fit(xs)
    centers = sorted(kmeans.cluster_centers_.flatten(), reverse=True)

    threshold = w / 6
    col1 = sorted(
        [b for b in bubbles if abs(b["x"] - centers[0]) < threshold],
        key=lambda b: b["y"],
    )
    col2 = sorted(
        [b for b in bubbles if abs(b["x"] - centers[1]) < threshold],
        key=lambda b: b["y"],
    )
    col3 = sorted(
        [b for b in bubbles if abs(b["x"] - centers[2]) < threshold],
        key=lambda b: b["y"],
    )
    return col1, col2, col3


def _extract_answers(bubbles, img=None):
    """
    Given a list of bubble dicts for one column, cluster by y into rows
    (up to 10) and extract per-row answers.
    Returns dict  {q_num: detected_value}  where detected_value is
    "صح"/"خطأ" for TF or 1-4 int for MCQ (or None for invalid rows).
    """
    if len(bubbles) < 5:
        return {}

    ys = np.array([b["y"] for b in bubbles]).reshape(-1, 1)
    row_kmeans = KMeans(n_clusters=min(10, len(bubbles)), n_init=10).fit(ys)
    row_centers = sorted(row_kmeans.cluster_centers_.flatten())

    answers = {}
    for _i, yc in enumerate(row_centers):
        row_bubs = sorted(
            [b for b in bubbles if abs(b["y"] - yc) < 20],
            key=lambda b: b["x"],
            reverse=True,
        )

        # Visualization
        if img is not None:
            for idx, b in enumerate(row_bubs):
                x1, y1, x2, y2 = b["box"]
                colour = (0, 255, 0) if b["filled"] else (0, 0, 255)
                cv2.rectangle(img, (x1, y1), (x2, y2), colour, 2)

        filled = [idx + 1 for idx, b in enumerate(row_bubs) if b["filled"]]
        answers[_i] = filled[0] if len(filled) == 1 else None

    return answers


def _extract_student_answers_from_bubbles(img, bubbles, tf_count, mcq_count, vis_img=None):
    """
    Given detected bubbles, extract student answers as a normalized dict.
    This is shared between single-model and auto-detect modes.

    Returns:
        student_answers_raw: dict {q_num: raw_value}
        student_answers_normalized: dict {q_num: normalized_value}
    """
    h, w = img.shape[:2]
    total_questions = tf_count + mcq_count

    col1, col2, col3 = _group_into_columns(bubbles, w)

    cols_data = [col1, col2, col3]
    col_start = []
    offset = 1
    for _ in cols_data:
        col_start.append(offset)
        offset += 10

    def _q_type(q_num):
        if q_num <= tf_count:
            return "tf"
        if q_num <= tf_count + mcq_count:
            return "mcq"
        return None

    student_answers_raw = {}
    student_answers_normalized = {}

    for ci, col in enumerate(cols_data):
        col_answers = _extract_answers(col, img=vis_img)
        base_q = col_start[ci]
        for row_idx, detected in col_answers.items():
            q_num = base_q + row_idx
            if q_num > total_questions:
                continue
            qt = _q_type(q_num)
            if qt is None:
                continue
            if detected is not None:
                if qt == "tf":
                    raw = "صح" if detected == 1 else "خطأ"
                else:
                    raw = detected
                student_answers_raw[q_num] = raw
                student_answers_normalized[q_num] = _normalize_answer(raw)
            else:
                student_answers_raw[q_num] = None
                student_answers_normalized[q_num] = None

    return student_answers_raw, student_answers_normalized


def _score_against_key(student_answers_normalized, answer_key, tf_count, mcq_count):
    """
    Score student answers against a given answer key.
    Returns dict with correct_count, wrong_count, unanswered_count, total_score, max_score, percentage.
    """
    total_questions = tf_count + mcq_count
    correct_count = 0
    wrong_count = 0
    unanswered_count = 0

    for q_num in range(1, total_questions + 1):
        student_norm = student_answers_normalized.get(q_num)
        key_raw = answer_key.get(str(q_num)) or answer_key.get(q_num)
        key_norm = _normalize_answer(key_raw) if key_raw is not None else None

        if student_norm is None:
            unanswered_count += 1
        elif student_norm is not None and key_norm is not None:
            if student_norm == key_norm:
                correct_count += 1
            else:
                wrong_count += 1
        else:
            wrong_count += 1

    max_score = tf_count * 1 + mcq_count * 2
    total_score = correct_count  # simplified: TF=1pt each, MCQ needs 2pt each
    # More accurate: count by type
    total_score = 0
    for q_num in range(1, total_questions + 1):
        qt = "tf" if q_num <= tf_count else "mcq"
        student_norm = student_answers_normalized.get(q_num)
        key_raw = answer_key.get(str(q_num)) or answer_key.get(q_num)
        key_norm = _normalize_answer(key_raw) if key_raw is not None else None
        if student_norm is not None and key_norm is not None and student_norm == key_norm:
            total_score += 1 if qt == "tf" else 2

    percentage = (total_score / max_score * 100) if max_score > 0 else 0.0

    return {
        "correct_count": correct_count,
        "wrong_count": wrong_count,
        "unanswered_count": unanswered_count,
        "total_score": total_score,
        "max_score": max_score,
        "percentage": round(percentage, 2),
    }


# ── Main grading logic (single model) ───────────────────────────────────────
def process_sheet(img_path, answer_key, tf_count=10, mcq_count=20, output_vis=None):
    """
    Full pipeline: detect → classify → group → extract → compare → score.

    Parameters
    ----------
    img_path : str
        Path to the answer-sheet image.
    answer_key : dict
        {q_num: db_answer_str}  where TF="true"/"false" and MCQ="0"/"1"/"2"/"3".
    tf_count : int
        Number of true/false questions.
    mcq_count : int
        Number of MCQ questions.
    output_vis : str or None
        If given, annotated image saved here.

    Returns
    -------
    dict  –  JSON-serialisable result.
    """
    # Read image
    if not os.path.isfile(img_path):
        raise FileNotFoundError(f"Image not found: {img_path}")
    img = cv2.imread(img_path)
    if img is None:
        raise ValueError(f"Could not read image: {img_path}")
    h, w = img.shape[:2]

    # Load models
    det_model, cls_model = _load_models()

    # Detect & classify
    bubbles = _detect_and_classify(img, det_model, cls_model)
    if not bubbles:
        raise RuntimeError("No bubbles detected in the image")

    vis_img = img.copy() if output_vis else None
    total_questions = tf_count + mcq_count

    student_answers_raw, student_answers_normalized = _extract_student_answers_from_bubbles(
        img, bubbles, tf_count, mcq_count, vis_img
    )

    # ── Convert to output format & compare with answer key ───────────────
    student_answers_output = {}
    details = []
    correct_count = 0
    wrong_count = 0
    unanswered_count = 0

    for q_num in range(1, total_questions + 1):
        qt = "tf" if q_num <= tf_count else "mcq"
        raw = student_answers_raw.get(q_num)

        # Convert student answer to DB format for comparison
        if qt == "tf":
            student_db = _omr_tf_to_db(raw)
            student_out = student_db  # "true" / "false" / None
        else:
            student_out = raw  # 1-based int or None
            student_db = _omr_mcq_to_db(raw)  # "0"-"3" or None

        # Normalize answer key value
        key_raw = answer_key.get(str(q_num)) or answer_key.get(q_num)
        key_normalized = _normalize_answer(key_raw) if key_raw is not None else None

        # Normalize student answer for comparison
        student_normalized = _normalize_answer(student_db) if student_db is not None else None
        if student_normalized is None and student_out is not None:
            student_normalized = _normalize_answer(student_out)

        # Determine correctness
        if student_out is None:
            is_correct = False
            unanswered_count += 1
        elif student_normalized is not None and key_normalized is not None:
            is_correct = student_normalized == key_normalized
            if is_correct:
                correct_count += 1
            else:
                wrong_count += 1
        else:
            is_correct = False
            wrong_count += 1

        # Build output answer key value for details
        if qt == "tf":
            correct_out = _normalize_answer(key_raw) if key_raw else None
        else:
            correct_out = _db_mcq_to_omr(key_raw) if key_raw else None

        if student_out is not None:
            student_answers_output[str(q_num)] = student_out

        details.append({
            "question": q_num,
            "student_answer": student_out,
            "correct_answer": correct_out,
            "is_correct": is_correct,
            "type": qt,
        })

    # ── Scoring ──────────────────────────────────────────────────────────
    max_score = tf_count * 1 + mcq_count * 2
    total_score = 0
    for d in details:
        if d["is_correct"]:
            total_score += 1 if d["type"] == "tf" else 2
    percentage = (total_score / max_score * 100) if max_score > 0 else 0.0

    # ── Visualization ────────────────────────────────────────────────────
    if output_vis and vis_img is not None:
        out_dir = os.path.dirname(output_vis)
        if out_dir:
            os.makedirs(out_dir, exist_ok=True)
        cv2.imwrite(output_vis, vis_img)

    return {
        "success": True,
        "student_answers": student_answers_output,
        "correct_count": correct_count,
        "wrong_count": wrong_count,
        "unanswered_count": unanswered_count,
        "total_score": total_score,
        "max_score": max_score,
        "percentage": round(percentage, 2),
        "details": details,
    }


# ── Auto-detect model & grade ───────────────────────────────────────────────
def auto_detect_and_grade(img_path, models, output_vis=None):
    """
    Automatically detect the model from the answer sheet image and grade it.

    Parameters
    ----------
    img_path : str
        Path to the answer-sheet image.
    models : list of dict
        Each dict has: id, name, modelCode, examId, tfCount, mcqCount, answerKey
    output_vis : str or None
        If given, annotated image saved here.

    Returns
    -------
    dict – JSON-serialisable result with detected model info + grading result.
    """
    if not models:
        raise RuntimeError("No models provided for auto-detection")

    # Step 1: Try QR code detection
    qr_data_list = detect_qr_code(img_path)
    detected_model = None
    detection_method = "fallback_score"

    if qr_data_list:
        detected_model = match_qr_to_model(qr_data_list, models)
        if detected_model:
            detection_method = "qr_code"

    # Step 2: If no QR match, use scoring fallback
    if detected_model is None:
        # Read image and detect bubbles once
        img = cv2.imread(img_path)
        if img is None:
            raise ValueError(f"Could not read image: {img_path}")

        det_model, cls_model = _load_models()
        bubbles = _detect_and_classify(img, det_model, cls_model)
        if not bubbles:
            raise RuntimeError("No bubbles detected in the image")

        # Use the TF/MCQ counts from the first model (they should be the same across models for same exam)
        first_tf = models[0].get("tfCount", 10)
        first_mcq = models[0].get("mcqCount", 20)

        vis_img = img.copy() if output_vis else None
        student_answers_raw, student_answers_normalized = _extract_student_answers_from_bubbles(
            img, bubbles, first_tf, first_mcq, vis_img
        )

        # Score against each model
        best_model = None
        best_percentage = -1

        for m in models:
            tf_c = m.get("tfCount", 10)
            mcq_c = m.get("mcqCount", 20)
            ak = m.get("answerKey", {})

            score = _score_against_key(student_answers_normalized, ak, tf_c, mcq_c)
            if score["percentage"] > best_percentage:
                best_percentage = score["percentage"]
                best_model = m

        detected_model = best_model
        detection_method = "fallback_score"

    # Step 3: Grade with the detected model
    tf_c = detected_model.get("tfCount", 10)
    mcq_c = detected_model.get("mcqCount", 20)
    ak = detected_model.get("answerKey", {})

    result = process_sheet(
        img_path=img_path,
        answer_key=ak,
        tf_count=tf_c,
        mcq_count=mcq_c,
        output_vis=output_vis,
    )

    # Add auto-detection metadata
    result["detected_model"] = {
        "id": detected_model.get("id"),
        "name": detected_model.get("name"),
        "modelCode": detected_model.get("modelCode"),
        "modelNumber": detected_model.get("modelNumber"),
    }
    result["detection_method"] = detection_method

    return result


# ── CLI entry point ──────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(
        description="OMR Engine v2.0 – grade answer sheets with auto model detection",
    )
    parser.add_argument("--image", required=True, help="Path to answer sheet image")

    # Mode: single model
    parser.add_argument(
        "--answer-key",
        default=None,
        help='JSON answer key (single model mode)',
    )
    parser.add_argument(
        "--tf-count", type=int, default=10, help="Number of TF questions (default: 10)"
    )
    parser.add_argument(
        "--mcq-count", type=int, default=20, help="Number of MCQ questions (default: 20)"
    )

    # Mode: auto-detect
    parser.add_argument(
        "--detect-model",
        action="store_true",
        help="Enable auto model detection mode",
    )
    parser.add_argument(
        "--models-json",
        default=None,
        help='JSON array of models with answer keys (auto-detect mode)',
    )
    parser.add_argument(
        "--exam-id",
        default=None,
        help="Exam ID for filtering models (auto-detect mode)",
    )

    parser.add_argument(
        "--output-vis", default=None, help="Optional path to save annotated visualization"
    )

    args = parser.parse_args()

    # Determine mode
    if args.detect_model:
        # Auto-detect mode
        if not args.models_json:
            json.dump({"success": False, "error": "--models-json required in auto-detect mode"}, sys.stdout)
            sys.exit(1)

        try:
            models = json.loads(args.models_json)
            if not isinstance(models, list) or len(models) == 0:
                raise ValueError("models must be a non-empty array")
        except (json.JSONDecodeError, ValueError) as exc:
            json.dump({"success": False, "error": f"Invalid --models-json: {exc}"}, sys.stdout)
            sys.exit(1)

        # Filter by exam ID if provided
        if args.exam_id:
            models = [m for m in models if m.get("examId") == args.exam_id]
            if not models:
                json.dump({"success": False, "error": f"No models found for exam {args.exam_id}"}, sys.stdout)
                sys.exit(1)

        try:
            result = auto_detect_and_grade(
                img_path=args.image,
                models=models,
                output_vis=args.output_vis,
            )
        except Exception as exc:
            result = {"success": False, "error": str(exc)}
    else:
        # Single model mode (backward compatible)
        if not args.answer_key:
            json.dump({"success": False, "error": "--answer-key required (or use --detect-model)"}, sys.stdout)
            sys.exit(1)

        try:
            answer_key = json.loads(args.answer_key)
        except json.JSONDecodeError as exc:
            json.dump({"success": False, "error": f"Invalid answer-key JSON: {exc}"}, sys.stdout)
            sys.exit(1)

        try:
            result = process_sheet(
                img_path=args.image,
                answer_key=answer_key,
                tf_count=args.tf_count,
                mcq_count=args.mcq_count,
                output_vis=args.output_vis,
            )
        except Exception as exc:
            result = {"success": False, "error": str(exc)}

    json.dump(result, sys.stdout, ensure_ascii=False, indent=2)
    sys.stdout.write("\n")
    sys.exit(0 if result.get("success") else 1)


if __name__ == "__main__":
    main()
