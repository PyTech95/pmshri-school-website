"""MongoDB connection and small helpers shared by the routers."""
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException
from pymongo import ASCENDING, DESCENDING, MongoClient

from . import config

_db = None


def get_db():
    global _db
    if _db is None:
        client = MongoClient(config.MONGO_URL, serverSelectionTimeoutMS=5000)
        _db = client[config.MONGO_DB]
    return _db


def set_db(db) -> None:
    """Swap the database (used by tests)."""
    global _db
    _db = db


def init_indexes(db) -> None:
    db.admins.create_index("username", unique=True)
    db.results.create_index([("exam_id", ASCENDING), ("roll_no", ASCENDING)], unique=True)
    db.results.create_index([("exam_id", ASCENDING), ("admission_no", ASCENDING)])
    db.submissions.create_index([("form_id", ASCENDING), ("created_at", DESCENDING)])
    db.notices.create_index([("date", DESCENDING)])


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def oid(value: str, english: bool = False) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=404, detail="This record was not found." if english else "यह रिकॉर्ड नहीं मिला।")


def ser(doc: dict | None) -> dict | None:
    """Mongo document -> JSON friendly dict with `id` instead of `_id`."""
    if doc is None:
        return None
    out = dict(doc)
    out["id"] = str(out.pop("_id"))
    return out
