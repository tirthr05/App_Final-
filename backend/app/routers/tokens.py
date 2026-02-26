"""
tokens.py — Refresh token issuance, rotation, and revocation.
"""
import secrets
import hashlib
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.db import get_db
from app.models import RefreshToken, User
from app.routers.auth import get_current_user
from app.security import create_access_token

router = APIRouter()


class RefreshIn(BaseModel):
    refresh_token: str


class RevokeIn(BaseModel):
    refresh_token: str


def _hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


@router.post("/issue")
def issue_refresh_token(db: Session = Depends(get_db), user=Depends(get_current_user)):
    raw = secrets.token_urlsafe(48)
    h = _hash_token(raw)
    rt = RefreshToken(user_id=user.id, token_hash=h, revoked=False)
    db.add(rt)
    db.commit()
    return {"refresh_token": raw}


@router.post("/refresh")
def refresh_access_token(body: RefreshIn, db: Session = Depends(get_db)):
    """
    Exchange a valid refresh token for a new access token.
    Uses user_id + role in payload (matching get_current_user expectations).
    """
    h = _hash_token(body.refresh_token)
    rt = db.query(RefreshToken).filter(RefreshToken.token_hash == h).first()

    if not rt or rt.revoked:
        raise HTTPException(status_code=401, detail="Invalid or revoked refresh token")

    user = db.query(User).filter(User.id == rt.user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User account no longer exists")

    access = create_access_token({"user_id": user.id, "role": user.role})
    return {"access_token": access, "token_type": "bearer"}


@router.post("/revoke")
def revoke_refresh_token(body: RevokeIn, db: Session = Depends(get_db), user=Depends(get_current_user)):
    h = _hash_token(body.refresh_token)
    rt = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == h, RefreshToken.user_id == user.id)
        .first()
    )
    if not rt:
        raise HTTPException(status_code=404, detail="Token not found")

    rt.revoked = True
    db.commit()
    return {"message": "Refresh token revoked"}


@router.post("/revoke-all")
def revoke_all_tokens(db: Session = Depends(get_db), user=Depends(get_current_user)):
    """Revoke all refresh tokens for the current user (e.g. on password change or logout-all)."""
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked == False,  # noqa: E712
    ).update({"revoked": True})
    db.commit()
    return {"message": "All refresh tokens revoked"}
