"""Passwords, admin tokens, captcha and rate limiting."""
import base64
import hashlib
import hmac
import io
import random
import secrets
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from PIL import Image, ImageDraw, ImageFont

from . import config
from .db import get_db
from .lang import say

# ---------------------------------------------------------------- passwords


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("ascii")


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("ascii"))
    except ValueError:
        return False


# ------------------------------------------------------------- admin tokens

_bearer = HTTPBearer(auto_error=False)


def create_token(username: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": username, "iat": now, "exp": now + timedelta(hours=config.JWT_HOURS)}
    return jwt.encode(payload, config.JWT_SECRET, algorithm="HS256")


def require_admin(request: Request, creds: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> dict:
    please_login = say(request, "कृपया लॉगिन करें।", "Please log in.")
    if creds is None:
        raise HTTPException(status_code=401, detail=please_login)
    try:
        payload = jwt.decode(creds.credentials, config.JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail=say(
            request, "सत्र समाप्त हो गया है, दोबारा लॉगिन करें।", "Your session has ended. Please log in again."))
    admin = get_db().admins.find_one({"username": payload.get("sub")})
    if not admin:
        raise HTTPException(status_code=401, detail=please_login)
    return admin


# ------------------------------------------------------------ rate limiting


def client_ip(request: Request) -> str:
    if config.TRUST_PROXY:
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


class RateLimiter:
    """Sliding window limiter kept in memory (enough for a single-server school site)."""

    def __init__(self, limit: int, window_seconds: int, message: str, message_en: str = ""):
        self.limit = limit
        self.window = window_seconds
        self.message = message
        self.message_en = message_en or message
        self._hits: dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, key: str, english: bool = False) -> None:
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] > self.window:
                hits.popleft()
            if len(hits) >= self.limit:
                raise HTTPException(status_code=429, detail=self.message_en if english else self.message)
            hits.append(now)
            if len(self._hits) > 20000:  # keep memory bounded
                self._hits.clear()

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


login_limiter = RateLimiter(8, 300, "बहुत अधिक प्रयास हुए। 5 मिनट बाद दोबारा कोशिश करें।", "Too many attempts. Try again after 5 minutes.")
lookup_limiter = RateLimiter(
    60, 300, "बहुत अधिक प्रयास हुए। कुछ मिनट बाद दोबारा कोशिश करें।", "Too many attempts. Try again after a few minutes."
)
submit_limiter = RateLimiter(
    10, 600, "आपने बहुत कम समय में कई फ़ॉर्म भेजे हैं। थोड़ी देर बाद कोशिश करें।",
    "You have sent several forms in a short time. Try again after a while.",
)

# ------------------------------------------------------------------ captcha

CAPTCHA_TTL = 300
_CAPTCHA_CHARS = "ABCDEFGHJKLMNPRSTUVWXYZ2345678"  # no look-alikes such as O/0, I/1
_used_tokens: dict[str, float] = {}
_used_lock = threading.Lock()
_rng = random.SystemRandom()


def _captcha_sig(text: str, expires: int, nonce: str) -> str:
    message = f"{text.upper()}|{expires}|{nonce}".encode()
    return hmac.new(config.JWT_SECRET.encode(), message, hashlib.sha256).hexdigest()


def _captcha_image(text: str) -> str:
    width, height = 190, 64
    img = Image.new("RGB", (width, height), (255, 251, 235))
    draw = ImageDraw.Draw(img)
    for _ in range(7):
        start = (_rng.randint(0, width), _rng.randint(0, height))
        end = (_rng.randint(0, width), _rng.randint(0, height))
        draw.line([start, end], fill=(_rng.randint(170, 220), _rng.randint(150, 200), _rng.randint(120, 170)), width=1)
    font = ImageFont.load_default(size=36)
    x = 14
    for ch in text:
        glyph = Image.new("RGBA", (44, 52), (0, 0, 0, 0))
        ImageDraw.Draw(glyph).text((6, 2), ch, font=font, fill=(_rng.randint(70, 130), 20, 20, 255))
        glyph = glyph.rotate(_rng.uniform(-22, 22), resample=Image.BICUBIC, expand=False)
        img.paste(glyph, (x, _rng.randint(2, 12)), glyph)
        x += _rng.randint(30, 35)
    for _ in range(120):
        draw.point((_rng.randint(0, width - 1), _rng.randint(0, height - 1)), fill=(150, 110, 90))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def new_captcha() -> dict:
    text = "".join(_rng.choice(_CAPTCHA_CHARS) for _ in range(5))
    expires = int(time.time()) + CAPTCHA_TTL
    nonce = secrets.token_urlsafe(9)
    token = f"{expires}.{nonce}.{_captcha_sig(text, expires, nonce)}"
    return {"token": token, "image": _captcha_image(text)}


def verify_captcha(token: str, answer: str) -> bool:
    """Each captcha can be tried once, so a wrong guess forces a new image."""
    try:
        expires_s, nonce, sig = token.split(".")
        expires = int(expires_s)
    except (ValueError, AttributeError):
        return False
    now = time.time()
    if expires < now:
        return False
    with _used_lock:
        for key in [k for k, exp in _used_tokens.items() if exp < now]:
            _used_tokens.pop(key, None)
        if token in _used_tokens:
            return False
        _used_tokens[token] = expires
    expected = _captcha_sig((answer or "").strip(), expires, nonce)
    return hmac.compare_digest(expected, sig)
