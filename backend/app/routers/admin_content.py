"""Admin panel: site settings, uploads and the simple content lists."""
import io
import secrets
from datetime import date

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from .. import config, schemas
from ..db import get_db, now_iso, oid, ser
from ..lang import is_english, say
from ..security import require_admin

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])

# ---------------------------------------------------------------- overview


@router.get("/stats")
def stats():
    db = get_db()
    return {
        "notices": db.notices.count_documents({}),
        "teachers": db.teachers.count_documents({}),
        "albums": db.albums.count_documents({}),
        "forms": db.forms.count_documents({}),
        "submissions": db.submissions.count_documents({}),
        "exams": db.exams.count_documents({}),
        "results": db.results.count_documents({}),
        "recent_submissions": [ser(s) for s in db.submissions.find().sort("created_at", -1).limit(5)],
    }


# ---------------------------------------------------------------- settings


@router.get("/settings")
def get_settings():
    doc = get_db().settings.find_one({"_id": "site"}) or {}
    doc.pop("_id", None)
    return doc


@router.put("/settings")
def put_settings(body: schemas.Settings):
    data = body.model_dump()
    get_db().settings.update_one({"_id": "site"}, {"$set": data}, upsert=True)
    return data


# ------------------------------------------------------------------ upload

_IMAGE_TYPES = {"JPEG", "PNG", "WEBP"}
_MAX_SIDE = 1800


@router.post("/upload")
async def upload(request: Request, file: UploadFile = File(...)):
    limit = config.MAX_UPLOAD_MB * 1024 * 1024
    content = await file.read(limit + 1)
    if len(content) > limit:
        raise HTTPException(413, say(
            request, f"फ़ाइल {config.MAX_UPLOAD_MB} MB से छोटी होनी चाहिए।", f"The file must be smaller than {config.MAX_UPLOAD_MB} MB."))
    if not content:
        raise HTTPException(400, say(request, "फ़ाइल खाली है।", "The file is empty."))

    folder = date.today().strftime("%Y-%m")
    target_dir = config.UPLOAD_DIR / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    name = secrets.token_hex(8)

    if content[:5] == b"%PDF-":
        path = target_dir / f"{name}.pdf"
        path.write_bytes(content)
        return {"url": f"/uploads/{folder}/{path.name}", "kind": "pdf"}

    # Anything else must be a real photo. Re-encoding strips hidden data and shrinks phone photos.
    try:
        image = Image.open(io.BytesIO(content))
        if image.format not in _IMAGE_TYPES:
            raise UnidentifiedImageError
        image = ImageOps.exif_transpose(image)
        image.thumbnail((_MAX_SIDE, _MAX_SIDE), Image.LANCZOS)
        has_alpha = image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info)
        if has_alpha:
            path = target_dir / f"{name}.png"
            image.convert("RGBA").save(path, format="PNG", optimize=True)
        else:
            path = target_dir / f"{name}.jpg"
            image.convert("RGB").save(path, format="JPEG", quality=84, optimize=True, progressive=True)
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HTTPException(400, say(
            request, "केवल JPG, PNG, WEBP फ़ोटो या PDF फ़ाइल अपलोड करें।", "Upload only a JPG, PNG or WEBP photo, or a PDF file."))
    return {"url": f"/uploads/{folder}/{path.name}", "kind": "image", "width": image.width, "height": image.height}


# ------------------------------------------------------------ simple lists


def _crud(name: str, model, sort: list[tuple[str, int]]):
    """List / add / edit / delete for one collection."""
    collection = lambda: get_db()[name]  # noqa: E731

    @router.get(f"/{name}", name=f"list_{name}")
    def list_items():
        return [ser(d) for d in collection().find().sort(sort)]

    @router.post(f"/{name}", name=f"create_{name}")
    def create_item(body: model):  # type: ignore[valid-type]
        data = body.model_dump()
        data["created_at"] = now_iso()
        inserted = collection().insert_one(data)
        return ser(collection().find_one({"_id": inserted.inserted_id}))

    def missing(request: Request) -> HTTPException:
        return HTTPException(404, say(request, "यह रिकॉर्ड नहीं मिला।", "This record was not found."))

    @router.put(f"/{name}/{{item_id}}", name=f"update_{name}")
    def update_item(item_id: str, body: model, request: Request):  # type: ignore[valid-type]
        key = oid(item_id, is_english(request))
        result = collection().update_one({"_id": key}, {"$set": body.model_dump()})
        if result.matched_count == 0:
            raise missing(request)
        return ser(collection().find_one({"_id": key}))

    @router.delete(f"/{name}/{{item_id}}", name=f"delete_{name}")
    def delete_item(item_id: str, request: Request):
        result = collection().delete_one({"_id": oid(item_id, is_english(request))})
        if result.deleted_count == 0:
            raise missing(request)
        return {"ok": True}


_crud("slides", schemas.Slide, [("order", 1)])
_crud("notices", schemas.Notice, [("date", -1)])
_crud("teachers", schemas.Teacher, [("order", 1), ("name", 1)])
_crud("facilities", schemas.Facility, [("order", 1)])
_crud("toppers", schemas.Topper, [("year", -1), ("rank", 1)])
_crud("albums", schemas.Album, [("date", -1)])
