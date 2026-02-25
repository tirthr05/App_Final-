import os
import shutil
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, BackgroundTasks, Request
from sqlalchemy.orm import Session

from app.db import get_db, SessionLocal
from app.models import Document
from app.routers.auth import require_admin, get_current_user
from app.ingest import ingest_document
from app.vectorstore import count_chunks_for_doc, delete_doc_vectors

router = APIRouter()

ALLOWED_EXTS = (".pdf", ".docx", ".txt")
MAX_UPLOAD_MB = 20
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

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
        doc = db.query(Document).filter(Document.id == doc_id).first()
        if doc:
            doc.status = "FAILED"
            db.commit()
    finally:
        db.close()

@router.post("/upload")
def upload_doc(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    admin=Depends(require_admin),
):
    filename = file.filename or ""
    if not filename.lower().endswith(ALLOWED_EXTS):
        raise HTTPException(status_code=400, detail="Only PDF, DOCX, TXT are allowed.")

    # Basic size check (Content-Length)
    cl = request.headers.get("content-length")
    if cl and int(cl) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail=f"File too large. Max {MAX_UPLOAD_MB}MB.")

    # Create DB record
    doc = Document(filename=filename, filepath="", status="UPLOADED")
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Save file to uploads/<doc_id>/<filename>
    folder = os.path.join("uploads", str(doc.id))
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, filename)

    # Stream copy with size enforcement
    written = 0
    with open(path, "wb") as f:
        while True:
            chunk = file.file.read(1024 * 1024)  # 1MB
            if not chunk:
                break
            written += len(chunk)
            if written > MAX_UPLOAD_BYTES:
                f.close()
                os.remove(path)
                raise HTTPException(status_code=413, detail=f"File too large. Max {MAX_UPLOAD_MB}MB.")
            f.write(chunk)

    doc.filepath = path
    doc.status = "PROCESSING"
    db.commit()

    # Background ingest
    background_tasks.add_task(_run_ingestion, doc.id, filename, path)

    base_url = str(request.base_url).rstrip("/")
    file_url = f"{base_url}/uploads/{doc.id}/{filename}"

    return {"doc_id": doc.id, "filename": filename, "status": doc.status, "file_url": file_url}

@router.get("")
def list_docs(db: Session = Depends(get_db), user=Depends(get_current_user)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [{"id": d.id, "filename": d.filename, "status": d.status, "created_at": str(d.created_at)} for d in docs]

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
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # Remove vectors for doc
    delete_doc_vectors(doc_id)

    # Remove files
    folder = os.path.join("uploads", str(doc_id))
    if os.path.exists(folder):
        shutil.rmtree(folder, ignore_errors=True)

    # Delete DB record
    db.delete(doc)
    db.commit()

    return {"message": "Document deleted", "doc_id": doc_id}