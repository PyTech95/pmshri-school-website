"""Everything the public website reads. No login needed.

Content is stored in both languages (e.g. `title` in Hindi and `title_en` in English) and the
website picks one. Messages written here follow the visitor's chosen language, which the
website sends in the `X-Lang` header.
"""
import re
import secrets
from datetime import date

from fastapi import APIRouter, HTTPException, Query, Request

from .. import schemas
from ..db import get_db, now_iso, oid, ser
from ..lang import is_english, say
from ..results_service import clean_id
from ..security import client_ip, lookup_limiter, new_captcha, submit_limiter, verify_captcha

router = APIRouter(prefix="/api/public", tags=["public"])

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _settings(db) -> dict:
    doc = db.settings.find_one({"_id": "site"}) or {}
    doc.pop("_id", None)
    return doc


def _album_card(album: dict) -> dict:
    photos = album.get("photos") or []
    return {
        "id": str(album["_id"]),
        "title": album.get("title", ""),
        "title_en": album.get("title_en", ""),
        "date": album.get("date", ""),
        "description": album.get("description", ""),
        "description_en": album.get("description_en", ""),
        "cover": album.get("cover") or (photos[0]["url"] if photos else ""),
        "count": len(photos),
    }


@router.get("/site")
def site():
    return _settings(get_db())


@router.get("/home")
def home():
    db = get_db()
    toppers = [ser(t) for t in db.toppers.find().sort([("year", -1), ("rank", 1)]).limit(60)]
    latest_year = toppers[0]["year"] if toppers else None
    return {
        "slides": [ser(s) for s in db.slides.find({"active": True}).sort("order", 1).limit(8)],
        "notices": [
            ser(n)
            for n in db.notices.find({"published": True}, {"body": 0, "body_en": 0}).sort([("pinned", -1), ("date", -1)]).limit(6)
        ],
        "facilities": [ser(f) for f in db.facilities.find().sort("order", 1).limit(6)],
        "toppers": [t for t in toppers if t["year"] == latest_year][:4],
        "albums": [_album_card(a) for a in db.albums.find().sort("date", -1).limit(3)],
        "open_forms": db.forms.count_documents({"is_open": True}),
        "published_exams": db.exams.count_documents({"published": True}),
    }


@router.get("/notices")
def notices(skip: int = Query(0, ge=0), limit: int = Query(20, ge=1, le=50)):
    db = get_db()
    query = {"published": True}
    cursor = db.notices.find(query).sort([("pinned", -1), ("date", -1)]).skip(skip).limit(limit)
    return {"items": [ser(n) for n in cursor], "total": db.notices.count_documents(query)}


@router.get("/notices/{notice_id}")
def notice(notice_id: str, request: Request):
    english = is_english(request)
    doc = get_db().notices.find_one({"_id": oid(notice_id, english), "published": True})
    if not doc:
        raise HTTPException(404, say(request, "यह सूचना नहीं मिली।", "This notice was not found."))
    return ser(doc)


@router.get("/teachers")
def teachers():
    return [ser(t) for t in get_db().teachers.find({"active": True}).sort([("order", 1), ("name", 1)])]


@router.get("/facilities")
def facilities():
    return [ser(f) for f in get_db().facilities.find().sort("order", 1)]


@router.get("/toppers")
def toppers():
    return [ser(t) for t in get_db().toppers.find().sort([("year", -1), ("rank", 1)])]


@router.get("/albums")
def albums():
    return [_album_card(a) for a in get_db().albums.find().sort("date", -1)]


@router.get("/albums/{album_id}")
def album(album_id: str, request: Request):
    doc = get_db().albums.find_one({"_id": oid(album_id, is_english(request))})
    if not doc:
        raise HTTPException(404, say(request, "यह एल्बम नहीं मिला।", "This album was not found."))
    return ser(doc)


# -------------------------------------------------------------------- forms


def _form_is_open(form: dict) -> bool:
    if not form.get("is_open"):
        return False
    last = form.get("last_date")
    return not last or last >= date.today().isoformat()


def _form_or_404(form_id: str, request: Request) -> dict:
    doc = get_db().forms.find_one({"_id": oid(form_id, is_english(request))})
    if not doc:
        raise HTTPException(404, say(request, "यह फ़ॉर्म नहीं मिला।", "This form was not found."))
    return doc


@router.get("/forms")
def forms():
    out = []
    for form in get_db().forms.find().sort("created_at", -1):
        if _form_is_open(form):
            item = ser(form)
            item.pop("fields", None)
            out.append(item)
    return out


@router.get("/forms/{form_id}")
def form(form_id: str, request: Request):
    doc = _form_or_404(form_id, request)
    item = ser(doc)
    item["accepting"] = _form_is_open(doc)
    return item


# What is wrong with an answer: (Hindi, English). {label} is the question as the visitor sees it.
_PROBLEMS = {
    "required": ("{label} भरना ज़रूरी है", "{label} is required"),
    "choose_one": ("{label}: कम से कम एक विकल्प चुनें", "{label}: choose at least one option"),
    "too_long": ("{label} बहुत लंबा है", "{label} is too long"),
    "number": ("{label} में केवल संख्या लिखें", "{label}: enter numbers only"),
    "phone": ("{label}: 10 अंकों का सही मोबाइल नंबर लिखें", "{label}: enter a valid 10-digit mobile number"),
    "email": ("{label}: सही ईमेल लिखें", "{label}: enter a valid email address"),
    "date": ("{label}: सही तारीख चुनें", "{label}: choose a valid date"),
    "option": ("{label}: सूची में से विकल्प चुनें", "{label}: choose an option from the list"),
}


@router.post("/forms/{form_id}/submit")
def submit_form(form_id: str, body: schemas.Submission, request: Request):
    english = is_english(request)
    db = get_db()
    form_doc = _form_or_404(form_id, request)
    if not _form_is_open(form_doc):
        raise HTTPException(400, say(
            request,
            "इस फ़ॉर्म की अंतिम तिथि निकल चुकी है या इसे बंद कर दिया गया है।",
            "This form is closed. Its last date has passed or the school has closed it.",
        ))
    submit_limiter.hit(client_ip(request), english)
    if body.website:  # bots fill hidden fields; pretend it worked
        return {"ok": True, "ref": "F-000000"}

    clean, errors = {}, {}

    def problem(field: dict, kind: str) -> None:
        label = (field.get("label_en") if english else "") or field["label"]
        errors[field["key"]] = _PROBLEMS[kind][1 if english else 0].format(label=label)

    for field in form_doc["fields"]:
        key, kind = field["key"], field["type"]
        raw = body.data.get(key)
        # Answers are always saved as the Hindi option text, whichever language the form was filled in.
        if kind == "checkbox":
            values = raw if isinstance(raw, list) else []
            values = [str(v) for v in values if str(v) in field.get("options", [])]
            if field.get("required") and not values:
                problem(field, "choose_one")
            clean[key] = values
            continue
        value = "" if raw is None else str(raw).strip()
        if not value:
            if field.get("required"):
                problem(field, "required")
            clean[key] = ""
            continue
        if len(value) > 2000:
            problem(field, "too_long")
        elif kind == "number" and not re.fullmatch(r"-?\d+(\.\d+)?", value):
            problem(field, "number")
        elif kind == "phone" and not re.fullmatch(r"[6-9]\d{9}", re.sub(r"[\s-]", "", value)):
            problem(field, "phone")
        elif kind == "email" and not _EMAIL.match(value):
            problem(field, "email")
        elif kind == "date":
            try:
                date.fromisoformat(value)
            except ValueError:
                problem(field, "date")
        elif kind in ("select", "radio") and value not in field.get("options", []):
            problem(field, "option")
        clean[key] = re.sub(r"[\s-]", "", value) if kind == "phone" else value

    if errors:
        raise HTTPException(422, {
            "message": say(request, "कृपया चिह्नित जानकारी ठीक करें।", "Please correct the marked details."),
            "fields": errors,
        })

    ref = "F-" + secrets.token_hex(3).upper()
    db.submissions.insert_one({"form_id": form_id, "ref": ref, "data": clean, "created_at": now_iso()})
    return {"ok": True, "ref": ref}


# ------------------------------------------------------------------ results


def _exam_card(exam: dict) -> dict:
    return {
        "name": exam["name"],
        "name_en": exam.get("name_en", ""),
        "class_name": exam["class_name"],
        "session": exam["session"],
    }


@router.get("/exams")
def exams():
    cursor = get_db().exams.find({"published": True}).sort("created_at", -1)
    return [{"id": str(e["_id"]), **_exam_card(e)} for e in cursor]


@router.get("/captcha")
def captcha():
    return new_captcha()


@router.post("/results/lookup")
def lookup(body: schemas.Lookup, request: Request):
    english = is_english(request)
    lookup_limiter.hit(client_ip(request), english)
    if not verify_captcha(body.captcha_token, body.captcha_answer):
        raise HTTPException(400, {"code": "captcha", "message": say(
            request,
            "चित्र के अक्षर सही नहीं हैं। नया चित्र देखकर दोबारा लिखें।",
            "The letters do not match the picture. Look at the new picture and type again.",
        )})
    db = get_db()
    exam = db.exams.find_one({"_id": oid(body.exam_id, english), "published": True})
    if not exam:
        raise HTTPException(404, say(request, "यह परीक्षा परिणाम अभी उपलब्ध नहीं है।", "This exam result is not available yet."))
    result = db.results.find_one({"exam_id": body.exam_id, body.id_type: clean_id(body.id_value), "dob": body.dob})
    if not result:
        # Same message whichever detail is wrong, so nobody can probe roll numbers.
        raise HTTPException(404, {"code": "nomatch", "message": say(
            request,
            "इस विवरण से कोई परिणाम नहीं मिला। रोल नंबर और जन्म तिथि जाँचकर दोबारा देखें।",
            "No result matches these details. Check the roll number and date of birth and try again.",
        )})
    out = ser(result)
    out.pop("exam_id", None)
    if not exam.get("show_rank"):
        out.pop("rank", None)
    out["exam"] = _exam_card(exam)
    return out
