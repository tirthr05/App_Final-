"""
auth.py — Authentication endpoints and shared auth dependencies.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr

from app.db import get_db
from app.models import User
from app.security import hash_password, verify_password, create_access_token, decode_token

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    role: str  # EMPLOYEE only via self-registration; ADMIN via /admin/users


class LoginIn(BaseModel):
    email: EmailStr
    password: str


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    try:
        payload = decode_token(token)
        user_id = payload.get("user_id")
        if user_id is None:
            raise ValueError("Missing user_id in token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin only")
    return user


@router.post("/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    """
    Public self-registration — EMPLOYEE role only.
    ADMIN accounts must be created via POST /admin/users by an existing admin.
    """
    role = data.role.upper()
    if role not in ["ADMIN", "EMPLOYEE"]:
        raise HTTPException(status_code=400, detail="role must be ADMIN or EMPLOYEE")

    if role == "ADMIN":
        raise HTTPException(
            status_code=403,
            detail="Admin accounts cannot be self-registered. Contact an existing administrator.",
        )

    if len(data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")

    exists = db.query(User).filter(User.email == data.email).first()
    if exists:
        raise HTTPException(status_code=400, detail="Email already registered")

    u = User(email=data.email, password_hash=hash_password(data.password), role=role)
    db.add(u)
    db.commit()
    db.refresh(u)
    return {"id": u.id, "email": u.email, "role": u.role}


@router.post("/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email/password")

    token = create_access_token({"user_id": user.id, "role": user.role})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "email": user.email, "role": user.role}
