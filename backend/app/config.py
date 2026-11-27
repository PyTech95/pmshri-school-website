"""Settings read from environment variables (.env supported)."""
import logging
import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_DIR = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")
load_dotenv(PROJECT_DIR / ".env")

log = logging.getLogger("school")


def _bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


MONGO_URL = os.getenv("MONGO_URL", "mongodb://127.0.0.1:27017")
MONGO_DB = os.getenv("MONGO_DB", "pmshri_school")

# Without JWT_SECRET a random one is used, so admins are logged out on restart.
JWT_SECRET = os.getenv("JWT_SECRET", "").strip()
if not JWT_SECRET:
    JWT_SECRET = secrets.token_urlsafe(48)
    log.warning("JWT_SECRET is not set; using a temporary secret for this run.")
JWT_HOURS = int(os.getenv("JWT_HOURS", "12"))

# Used only to create the first admin when the database has none.
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin").strip() or "admin"
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", str(BACKEND_DIR / "uploads"))).resolve()
FRONTEND_DIST = Path(os.getenv("FRONTEND_DIST", str(PROJECT_DIR / "frontend" / "dist"))).resolve()
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "8"))

# Comma separated list, needed only when the frontend runs on another origin (e.g. Vite dev server).
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]

# Set true when running behind nginx so the real visitor IP is used for rate limits.
TRUST_PROXY = _bool("TRUST_PROXY")

# Fill an empty database with demo content on first start.
SEED_DEMO = _bool("SEED_DEMO")

# Interactive API documentation at /api/docs (keep off on the live server).
API_DOCS = _bool("API_DOCS")
