"""Admin panel: exams and student results (manual entry or Excel upload)."""
import re

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from fastapi.responses import Response

from .. import config, schemas
from ..db import get_db, now_iso, oid, ser
from ..lang import is_english, say
from ..results_service import clean_id, compute, parse_sheet, recompute_ranks, sample_workbook
from ..security import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin-results"], dependencies=[Depends(require_admin)])


def _exam_or_404(exam_id: str, request: Request) -> dict:
    exam = get_db().exams.find_one({"_id": oid(exam_id, is_english(request))})
    if not exam:
        raise HTTPException(404, say(request, "यह परीक्षा नहीं मिली।", "This exam was not found."))
    return exam


@router.get("/exams")
def list_exams():
    db = get_db()
    out = []
    for exam in db.exams.find().sort("created_at", -1):
        item = ser(exam)
        item["results"] = db.results.count_documents({"exam_id": item["id"]})
        out.append(item)
    return out


@router.get("/exams/template.xlsx")
def template(request: Request):
    return Response(
        sample_workbook(is_english(request)),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="result-template.xlsx"'},
    )


@router.post("/exams")
def create_exam(body: schemas.Exam):
    data = body.model_dump()
    data["created_at"] = now_iso()
    inserted = get_db().exams.insert_one(data)
    return ser(get_db().exams.find_one({"_id": inserted.inserted_id}))


@router.get("/exams/{exam_id}")
def get_exam(exam_id: str, request: Request):
    item = ser(_exam_or_404(exam_id, request))
    item["results"] = get_db().results.count_documents({"exam_id": exam_id})
    return item


@router.put("/exams/{exam_id}")
def update_exam(exam_id: str, body: schemas.Exam, request: Request):
    db = get_db()
    old = _exam_or_404(exam_id, request)
    db.exams.update_one({"_id": old["_id"]}, {"$set": body.model_dump()})
    if old.get("pass_percent") != body.pass_percent:  # pass rule changed -> refresh every marksheet
        for row in list(db.results.find({"exam_id": exam_id})):
            db.results.update_one({"_id": row["_id"]}, {"$set": compute(row["marks"], body.pass_percent)})
    return ser(db.exams.find_one({"_id": old["_id"]}))


@router.delete("/exams/{exam_id}")
def delete_exam(exam_id: str, request: Request):
    db = get_db()
    exam = _exam_or_404(exam_id, request)
    db.exams.delete_one({"_id": exam["_id"]})
    db.results.delete_many({"exam_id": exam_id})
    return {"ok": True}


@router.get("/exams/{exam_id}/results")
def list_results(
    exam_id: str,
    request: Request,
    q: str = Query("", max_length=60),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    db = get_db()
    _exam_or_404(exam_id, request)
    query: dict = {"exam_id": exam_id}
    if q.strip():
        pattern = re.escape(q.strip())
        query["$or"] = [
            {"roll_no": {"$regex": pattern, "$options": "i"}},
            {"name": {"$regex": pattern, "$options": "i"}},
            {"name_en": {"$regex": pattern, "$options": "i"}},
        ]
    cursor = db.results.find(query).sort("roll_no", 1).skip(skip).limit(limit)
    return {"items": [ser(r) for r in cursor], "total": db.results.count_documents(query)}


@router.post("/exams/{exam_id}/results")
def save_result(exam_id: str, body: schemas.ResultIn, request: Request):
    """Add one student's result, or replace it when the roll number already exists."""
    db = get_db()
    exam = _exam_or_404(exam_id, request)
    data = body.model_dump()
    data["roll_no"] = clean_id(data["roll_no"])
    data["admission_no"] = clean_id(data["admission_no"])
    for mark in data["marks"]:
        if mark["absent"] or mark["obtained"] is None:
            mark["obtained"], mark["absent"] = None, True
        elif mark["obtained"] > mark["max"]:
            raise HTTPException(422, say(
                request,
                f"{mark['subject']}: प्राप्तांक पूर्णांक से अधिक नहीं हो सकते।",
                f"{mark['subject']}: marks obtained cannot be more than the full marks.",
            ))
    data.update(compute(data["marks"], exam.get("pass_percent", 33)))
    db.results.update_one(
        {"exam_id": exam_id, "roll_no": data["roll_no"]},
        {"$set": data, "$setOnInsert": {"created_at": now_iso()}},
        upsert=True,
    )
    recompute_ranks(db, exam_id)
    return ser(db.results.find_one({"exam_id": exam_id, "roll_no": data["roll_no"]}))


@router.delete("/results/{result_id}")
def delete_result(result_id: str, request: Request):
    db = get_db()
    row = db.results.find_one({"_id": oid(result_id, is_english(request))})
    if not row:
        raise HTTPException(404, say(request, "यह परिणाम नहीं मिला।", "This result was not found."))
    db.results.delete_one({"_id": row["_id"]})
    recompute_ranks(db, row["exam_id"])
    return {"ok": True}


@router.post("/exams/{exam_id}/import")
async def import_results(exam_id: str, request: Request, file: UploadFile = File(...), dry_run: bool = False):
    """Excel/CSV upload. Good rows are saved, bad rows are reported with their row number."""
    db = get_db()
    exam = _exam_or_404(exam_id, request)
    limit = config.MAX_UPLOAD_MB * 1024 * 1024
    content = await file.read(limit + 1)
    if len(content) > limit:
        raise HTTPException(413, say(
            request, f"फ़ाइल {config.MAX_UPLOAD_MB} MB से छोटी होनी चाहिए।", f"The file must be smaller than {config.MAX_UPLOAD_MB} MB."))
    try:
        parsed = parse_sheet(file.filename or "", content, exam.get("pass_percent", 33), is_english(request))
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    except Exception:
        raise HTTPException(400, say(
            request,
            "फ़ाइल पढ़ी नहीं जा सकी। नमूना फ़ाइल डाउनलोड करके उसी में परिणाम भरें।",
            "The file could not be read. Download the sample file and fill the results in it.",
        ))

    if not dry_run and parsed["rows"]:
        stamp = now_iso()
        for row in parsed["rows"]:
            db.results.update_one(
                {"exam_id": exam_id, "roll_no": row["roll_no"]},
                {"$set": {**row, "exam_id": exam_id}, "$setOnInsert": {"created_at": stamp}},
                upsert=True,
            )
        recompute_ranks(db, exam_id)

    return {
        "saved": 0 if dry_run else len(parsed["rows"]),
        "valid": len(parsed["rows"]),
        "errors": parsed["errors"][:100],
        "error_count": len(parsed["errors"]),
        "subjects": parsed["subjects"],
        "dry_run": dry_run,
    }


@router.post("/exams/{exam_id}/make-toppers")
def make_toppers(exam_id: str, request: Request, count: int = Query(3, ge=1, le=10)):
    """Copy the top rank holders of this exam into the public toppers list."""
    db = get_db()
    exam = _exam_or_404(exam_id, request)
    exam_label = f"{exam['name']} ({exam['class_name']})"
    exam_label_en = f"{exam['name_en']} (Class {exam['class_name']})" if exam.get("name_en") else ""
    added = 0
    rows = db.results.find({"exam_id": exam_id, "status": "PASS", "rank": {"$lte": count}}).sort("rank", 1).limit(count * 3)
    for row in rows:
        exists = db.toppers.find_one({"name": row["name"], "exam": exam_label, "year": exam["session"]})
        if exists:
            continue
        db.toppers.insert_one({
            "name": row["name"],
            "name_en": row.get("name_en", ""),
            "year": exam["session"],
            "class_name": exam["class_name"],
            "exam": exam_label,
            "exam_en": exam_label_en,
            "rank": row["rank"],
            "score": f"{row['percentage']}%",
            "photo": "",
            "created_at": now_iso(),
        })
        added += 1
    return {"added": added}
