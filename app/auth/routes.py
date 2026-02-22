from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from app.db import SessionLocal
from app.models import User
from .security import hash_password, verify_password, create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

@router.post("/register")
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        return {"success": False, "message": "Email already registered."}

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="user"
    )
    db.add(user)
    db.commit()

    return {"success": True, "message": "Registered successfully."}

@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        return {"success": False, "message": "Invalid email or password."}

    if not verify_password(payload.password, user.password_hash):
        return {"success": False, "message": "Invalid email or password."}

    token = create_access_token(subject=user.email, role=user.role)

    return {
        "success": True,
        "message": "Login successful.",
        "token": token,
        "role": user.role
    }