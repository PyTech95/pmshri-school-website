"""Admin login."""
from fastapi import APIRouter, Depends, HTTPException, Request

from .. import schemas
from ..db import get_db
from ..lang import is_english, say
from ..security import client_ip, create_token, hash_password, login_limiter, require_admin, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login")
def login(body: schemas.Login, request: Request):
    login_limiter.hit(f"{client_ip(request)}|{body.username.lower()}", is_english(request))
    admin = get_db().admins.find_one({"username": body.username.lower()})
    if not admin or not verify_password(body.password, admin["password_hash"]):
        raise HTTPException(401, say(request, "यूज़रनेम या पासवर्ड गलत है।", "Wrong username or password."))
    return {"token": create_token(admin["username"]), "username": admin["username"]}


@router.get("/me")
def me(admin: dict = Depends(require_admin)):
    return {"username": admin["username"]}


@router.post("/change-password")
def change_password(body: schemas.ChangePassword, request: Request, admin: dict = Depends(require_admin)):
    if not verify_password(body.current_password, admin["password_hash"]):
        raise HTTPException(400, say(request, "मौजूदा पासवर्ड गलत है।", "The current password is wrong."))
    get_db().admins.update_one({"_id": admin["_id"]}, {"$set": {"password_hash": hash_password(body.new_password)}})
    return {"ok": True}
