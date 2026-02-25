import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db import get_db
from app.models import Document, ChatLog
from app.routers.auth import require_admin

router = APIRouter()

@router.get("/docs")
def admin_docs(db: Session = Depends(get_db), admin=Depends(require_admin)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [
        {"id": d.id, "filename": d.filename, "status": d.status, "created_at": str(d.created_at)}
        for d in docs
    ]

@router.get("/logs")
def admin_logs(limit: int = 20, db: Session = Depends(get_db), admin=Depends(require_admin)):
    logs = db.query(ChatLog).order_by(ChatLog.created_at.desc()).limit(limit).all()
    out = []
    for l in logs:
        try:
            sources = json.loads(l.sources) if l.sources else []
        except Exception:
            sources = l.sources
        out.append({
            "id": l.id,
            "user_id": l.user_id,
            "question": l.question,
            "answer": l.answer,
            "sources": sources,
            "created_at": str(l.created_at)
        })
    return out

@router.get("/stats")
def admin_stats(db: Session = Depends(get_db), admin=Depends(require_admin)):
    total_docs = db.query(func.count(Document.id)).scalar() or 0
    indexed_docs = db.query(func.count(Document.id)).filter(Document.status == "INDEXED").scalar() or 0
    failed_docs = db.query(func.count(Document.id)).filter(Document.status == "FAILED").scalar() or 0

    total_queries = db.query(func.count(ChatLog.id)).scalar() or 0

    return {
        "documents": {
            "total": total_docs,
            "indexed": indexed_docs,
            "failed": failed_docs
        },
        "queries": {
            "total": total_queries
        }
    }