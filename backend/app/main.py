"""School website API. Also serves the built React app, so one process is enough on a small server."""
import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from pymongo.errors import PyMongoError

from . import config, demo_art
from .db import get_db, init_indexes
from .lang import say
from .routers import admin_content, admin_forms, admin_results, auth, public
from .seed import ensure_admin, ensure_settings, seed_demo

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger("school")


@asynccontextmanager
async def lifespan(_: FastAPI):
    db = get_db()
    try:
        init_indexes(db)
    except PyMongoError:
        log.error(
            "Cannot reach MongoDB. Check MONGO_URL; with MongoDB Atlas, also allow this server under Network Access."
        )
        raise
    ensure_admin(db)
    if config.SEED_DEMO:
        if seed_demo(db):
            log.info("Demo content loaded.")
        # A host without a permanent disk (Render's free plan) starts with an empty uploads folder
        # after every restart, so the demo pictures are written again each time.
        demo_art.write_all(config.UPLOAD_DIR / "demo")
    ensure_settings(db)
    config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="PM SHRI School Website",
    lifespan=lifespan,
    docs_url="/api/docs" if config.API_DOCS else None,
    redoc_url=None,
    openapi_url="/api/openapi.json" if config.API_DOCS else None,
)

# The site has no inline scripts, so scripts are limited to our own files.
CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; "
    "font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
)

_demo_flag = {"value": False, "checked": 0.0}


def demo_mode() -> bool:
    """True while the site shows sample content; re-read from the database at most every 30 seconds."""
    now = time.monotonic()
    if now - _demo_flag["checked"] > 30 or _demo_flag["checked"] == 0:
        try:
            doc = get_db().settings.find_one({"_id": "site"}, {"demo_mode": 1}) or {}
            _demo_flag["value"] = bool(doc.get("demo_mode"))
        except Exception:  # database briefly unreachable: keep the last known value
            pass
        _demo_flag["checked"] = now
    return _demo_flag["value"]

if config.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.CORS_ORIGINS,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    elif not request.url.path.startswith("/uploads/"):
        response.headers.setdefault("Content-Security-Policy", CSP)
    if demo_mode():  # keep a demo with sample names and marks out of Google
        response.headers.setdefault("X-Robots-Tag", "noindex, nofollow")
    return response


@app.exception_handler(Exception)
async def unexpected_error(request: Request, exc: Exception):
    log.exception("Unhandled error: %s", exc)
    detail = say(request, "सर्वर में कुछ गड़बड़ी हुई। थोड़ी देर बाद दोबारा कोशिश करें।", "Something went wrong on the server. Try again after a while.")
    return JSONResponse(status_code=500, content={"detail": detail})


@app.get("/api/health")
def health():
    get_db().command("ping")
    return {"ok": True}


app.include_router(public.router)
app.include_router(auth.router)
app.include_router(admin_content.router)
app.include_router(admin_forms.router)
app.include_router(admin_results.router)

config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")

# ---- built frontend (frontend/dist). In development Vite serves the frontend instead.
_dist = config.FRONTEND_DIST
if (_dist / "index.html").is_file():
    if (_dist / "assets").is_dir():
        app.mount("/assets", StaticFiles(directory=_dist / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        if path.startswith(("api/", "uploads/", "assets/")):
            raise HTTPException(404, "Not found")
        candidate = (_dist / path).resolve()
        if path and candidate.is_file() and _dist in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(_dist / "index.html", headers={"Cache-Control": "no-cache"})
else:
    log.info("frontend/dist not found: API only. Run `npm run build` in frontend/ to serve the website from here.")
