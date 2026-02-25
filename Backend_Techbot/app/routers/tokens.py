import secrets
import hashlib
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import RefreshToken
from app.routers.auth import get_current_user
from app.security import create_access_token

router = APIRouter()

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
def refresh_access_token(refresh_token: str, db: Session = Depends(get_db)):
    h = _hash_token(refresh_token)
    rt = db.query(RefreshToken).filter(RefreshToken.token_hash == h).first()
    if not rt or rt.revoked:
        raise HTTPException(status_code=401, detail="Invalid or revoked refresh token")

    access = create_access_token({"sub": str(rt.user_id)})
    return {"access_token": access, "token_type": "bearer"}

@router.post("/revoke")
def revoke_refresh_token(refresh_token: str, db: Session = Depends(get_db), user=Depends(get_current_user)):
    h = _hash_token(refresh_token)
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