"""
docs.py — Document upload, listing, retrieval, and deletion endpoints.
Upload size limits are loaded from config.py.
"""
import os
import shutil
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks, Request
from sqlalchemy.orm import Session

from app.config import UPLOADS_DIR, MAX_UPLOAD_MB, MAX_UPLOAD_BYTES
from app.db import get_db, SessionLocal
from app.models import Document
from app.routers.auth import require_admin, get_current_user
from app.ingest import ingest_document
from app.vectorstore import count_chunks_for_doc, delete_doc_vectors

router = APIRouter()

ALLOWED_EXTS = (".pdf", ".docx", ".txt")


def _run_ingestion(doc_id: int, filename: str, filepath: str):
    db = SessionLocal()
    try:
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            return

        doc.status = "PROCESSING"
        db.commit()

        added = ingest_document(doc_id=doc_id, filename=filename, filepath=filepath)
        doc.status = "INDEXED" if added > 0 else "FAILED"
        db.commit()
    except Exception:
        try:
            doc = db.query(Document).filter(Document.id == doc_id).first()
            if doc:
                doc.status = "FAILED"
                db.commit()
        except Exception:
            db.rollback()
    finally:
        db.close()


@router.post("/upload")
def upload_doc(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    # FIX: was require_admin — now any authenticated user can upload
    user=Depends(get_current_user),
):
    filename = (file.filename or "").strip()
    if not filename:
        raise HTTPException(status_code=400, detail="Filename is missing.")

    if not filename.lower().endswith(ALLOWED_EXTS):
        raise HTTPException(status_code=400, detail="Only PDF, DOCX, and TXT files are allowed.")

    # Content-Length is advisory only (can be omitted or spoofed).
    # Hard enforcement happens during streaming read below.
    cl = request.headers.get("content-length")
    if cl and int(cl) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail=f"File too large. Max {MAX_UPLOAD_MB} MB.")

    doc = Document(filename=filename, filepath="", status="UPLOADED")
    db.add(doc)
    db.commit()
    db.refresh(doc)

    folder = os.path.join(UPLOADS_DIR, str(doc.id))
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, filename)

    written = 0
    try:
        with open(path, "wb") as f:
            while True:
                chunk = file.file.read(1024 * 1024)  # 1 MB chunks
                if not chunk:
                    break
                written += len(chunk)
                if written > MAX_UPLOAD_BYTES:
                    raise HTTPException(
                        status_code=413, detail=f"File too large. Max {MAX_UPLOAD_MB} MB."
                    )
                f.write(chunk)
    except HTTPException:
        if os.path.exists(path):
            os.remove(path)
        db.delete(doc)
        db.commit()
        raise

    doc.filepath = path
    doc.status = "PROCESSING"
    db.commit()

    background_tasks.add_task(_run_ingestion, doc.id, filename, path)

    base_url = str(request.base_url).rstrip("/")
    file_url = f"{base_url}/uploads/{doc.id}/{filename}"

    return {
        "doc_id": doc.id,
        "filename": filename,
        "status": doc.status,
        "file_url": file_url,
    }


@router.get("")
def list_docs(db: Session = Depends(get_db), user=Depends(get_current_user)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [
        {"id": d.id, "filename": d.filename, "status": d.status, "created_at": str(d.created_at)}
        for d in docs
    ]


@router.get("/{doc_id}")
def get_doc(doc_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    return {
        "id": doc.id,
        "filename": doc.filename,
        "status": doc.status,
        "created_at": str(doc.created_at),
        "chunk_count": count_chunks_for_doc(doc_id),
    }


@router.delete("/{doc_id}")
def delete_doc(doc_id: int, db: Session = Depends(get_db), admin=Depends(require_admin)):
    # DELETE stays admin-only — regular users cannot delete documents
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    delete_doc_vectors(doc_id)

    folder = os.path.join(UPLOADS_DIR, str(doc_id))
    if os.path.exists(folder):
        shutil.rmtree(folder, ignore_errors=True)

    db.delete(doc)
    db.commit()

    return {"message": "Document deleted", "doc_id": doc_id}