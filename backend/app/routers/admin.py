"""
admin.py — Admin-only endpoints for docs, logs, stats, and user management.
"""
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel, EmailStr

from app.db import get_db
from app.models import Document, ChatLog, User
from app.routers.auth import require_admin
from app.security import hash_password

router = APIRouter()


# ── Documents ──────────────────────────────────────────────────────────────────

@router.get("/docs")
def admin_docs(db: Session = Depends(get_db), admin=Depends(require_admin)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [
        {"id": d.id, "filename": d.filename, "status": d.status, "created_at": str(d.created_at)}
        for d in docs
    ]


# ── Chat Logs ──────────────────────────────────────────────────────────────────

@router.get("/logs")
def admin_logs(limit: int = 20, db: Session = Depends(get_db), admin=Depends(require_admin)):
    limit = max(1, min(limit, 200))
    logs = db.query(ChatLog).order_by(ChatLog.created_at.desc()).limit(limit).all()

    out = []
    for log in logs:
        try:
            sources = json.loads(log.sources) if log.sources else []
        except Exception:
            sources = log.sources
        out.append({
            "id": log.id,
            "user_id": log.user_id,
            "question": log.question,
            "answer": log.answer,
            "sources": sources,
            "conversation_id": log.conversation_id,
            "created_at": str(log.created_at),
        })
    return out


# ── Stats ──────────────────────────────────────────────────────────────────────

@router.get("/stats")
def admin_stats(db: Session = Depends(get_db), admin=Depends(require_admin)):
    total_docs = db.query(func.count(Document.id)).scalar() or 0
    indexed_docs = db.query(func.count(Document.id)).filter(Document.status == "INDEXED").scalar() or 0
    failed_docs = db.query(func.count(Document.id)).filter(Document.status == "FAILED").scalar() or 0
    processing_docs = db.query(func.count(Document.id)).filter(Document.status == "PROCESSING").scalar() or 0
    total_queries = db.query(func.count(ChatLog.id)).scalar() or 0
    total_users = db.query(func.count(User.id)).scalar() or 0

    return {
        "documents": {
            "total": total_docs,
            "indexed": indexed_docs,
            "processing": processing_docs,
            "failed": failed_docs,
        },
        "queries": {"total": total_queries},
        "users": {"total": total_users},
    }


# ── User Management ────────────────────────────────────────────────────────────

class CreateUserIn(BaseModel):
    email: EmailStr
    password: str
    role: str  # ADMIN or EMPLOYEE


@router.get("/users")
def list_users(db: Session = Depends(get_db), admin=Depends(require_admin)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {"id": u.id, "email": u.email, "role": u.role, "created_at": str(u.created_at)}
        for u in users
    ]


@router.post("/users")
def create_user(data: CreateUserIn, db: Session = Depends(get_db), admin=Depends(require_admin)):
    """The only way to create ADMIN accounts. Regular /auth/register is EMPLOYEE-only."""
    role = data.role.upper()
    if role not in ["ADMIN", "EMPLOYEE"]:
        raise HTTPException(status_code=400, detail="role must be ADMIN or EMPLOYEE")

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


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account.")

    db.delete(user)
    db.commit()
    return {"message": "User deleted", "user_id": user_id}
