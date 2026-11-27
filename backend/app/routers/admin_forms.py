"""Admin panel: online forms and the applications received."""
import csv
import io

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import Response

from .. import schemas
from ..db import get_db, now_iso, oid, ser
from ..lang import is_english, say
from ..security import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin-forms"], dependencies=[Depends(require_admin)])


def _form_or_404(form_id: str, request: Request) -> dict:
    form = get_db().forms.find_one({"_id": oid(form_id, is_english(request))})
    if not form:
        raise HTTPException(404, say(request, "यह फ़ॉर्म नहीं मिला।", "This form was not found."))
    return form


def _prepare(body: schemas.FormDef, request: Request) -> dict:
    """Give every question a stable key (f1, f2 ...) so old answers stay readable after edits."""
    data = body.model_dump()
    used = {f["key"] for f in data["fields"] if f["key"]}
    counter = 1
    seen = set()
    for field in data["fields"]:
        if not field["key"] or field["key"] in seen:
            while f"f{counter}" in used:
                counter += 1
            field["key"] = f"f{counter}"
            used.add(field["key"])
        seen.add(field["key"])
        if field["type"] in ("select", "radio", "checkbox"):
            # keep each English option next to its Hindi option, even when blank lines are dropped
            english = field["options_en"] + [""] * len(field["options"])
            pairs = [(option, english[i]) for i, option in enumerate(field["options"]) if option]
            field["options"] = [hindi for hindi, _ in pairs]
            field["options_en"] = [eng for _, eng in pairs]
            if len(field["options"]) < 1:
                raise HTTPException(422, say(
                    request,
                    f"“{field['label']}” के लिए कम से कम एक विकल्प लिखें।",
                    f"Write at least one option for “{field['label']}”.",
                ))
        else:
            field["options"], field["options_en"] = [], []
    return data


@router.get("/forms")
def list_forms():
    db = get_db()
    out = []
    for form in db.forms.find().sort("created_at", -1):
        item = ser(form)
        item["submissions"] = db.submissions.count_documents({"form_id": item["id"]})
        out.append(item)
    return out


@router.post("/forms")
def create_form(body: schemas.FormDef, request: Request):
    data = _prepare(body, request)
    data["created_at"] = now_iso()
    inserted = get_db().forms.insert_one(data)
    return ser(get_db().forms.find_one({"_id": inserted.inserted_id}))


@router.get("/forms/{form_id}")
def get_form(form_id: str, request: Request):
    return ser(_form_or_404(form_id, request))


@router.put("/forms/{form_id}")
def update_form(form_id: str, body: schemas.FormDef, request: Request):
    form = _form_or_404(form_id, request)
    get_db().forms.update_one({"_id": form["_id"]}, {"$set": _prepare(body, request)})
    return ser(get_db().forms.find_one({"_id": form["_id"]}))


@router.delete("/forms/{form_id}")
def delete_form(form_id: str, request: Request):
    db = get_db()
    form = _form_or_404(form_id, request)
    db.forms.delete_one({"_id": form["_id"]})
    db.submissions.delete_many({"form_id": form_id})
    return {"ok": True}


@router.get("/forms/{form_id}/submissions")
def list_submissions(form_id: str, request: Request, skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=200)):
    db = get_db()
    form = _form_or_404(form_id, request)
    query = {"form_id": form_id}
    cursor = db.submissions.find(query).sort("created_at", -1).skip(skip).limit(limit)
    return {"form": ser(form), "items": [ser(s) for s in cursor], "total": db.submissions.count_documents(query)}


def _in_words(field: dict, option, english: bool) -> str:
    """A chosen option is saved in Hindi; in English it is written by the English name typed for it."""
    options, names = field.get("options") or [], field.get("options_en") or []
    if english and option in options and options.index(option) < len(names) and names[options.index(option)]:
        return names[options.index(option)]
    return str(option or "")


def _csv_cell(field: dict, value, english: bool) -> str:
    text = ", ".join(_in_words(field, v, english) for v in value) if isinstance(value, list) else _in_words(field, value, english)
    # Stop spreadsheet programs from running a cell as a formula.
    return "'" + text if text[:1] in ("=", "+", "-", "@") else text


@router.get("/forms/{form_id}/submissions.csv")
def export_submissions(form_id: str, request: Request):
    """The list opens in Excel. Headings and chosen options follow the language of the admin panel; typed answers are as submitted."""
    db = get_db()
    english = is_english(request)
    form = _form_or_404(form_id, request)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    first = ["No.", "Receipt no.", "Date"] if english else ["क्रमांक", "रसीद संख्या", "दिनांक"]
    writer.writerow(first + [(f.get("label_en") if english else "") or f["label"] for f in form["fields"]])
    cursor = db.submissions.find({"form_id": form_id}).sort("created_at", 1)
    for number, sub in enumerate(cursor, start=1):
        row = [number, sub.get("ref", ""), sub.get("created_at", "")[:10]]
        row += [_csv_cell(f, sub.get("data", {}).get(f["key"]), english) for f in form["fields"]]
        writer.writerow(row)
    payload = "﻿" + buffer.getvalue()  # BOM so Excel shows Hindi correctly
    return Response(
        payload.encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="applications-{form_id}.csv"'},
    )


@router.delete("/submissions/{submission_id}")
def delete_submission(submission_id: str, request: Request):
    result = get_db().submissions.delete_one({"_id": oid(submission_id, is_english(request))})
    if result.deleted_count == 0:
        raise HTTPException(404, say(request, "यह आवेदन नहीं मिला।", "This application was not found."))
    return {"ok": True}
