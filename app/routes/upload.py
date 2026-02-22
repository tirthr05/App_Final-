import os
import re
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException
from pypdf import PdfReader

from app.chroma_client import get_collection

router = APIRouter()

UPLOAD_DIR = "data/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def extract_pdf_text(path: str) -> str:
    reader = PdfReader(path)
    parts = []
    for page in reader.pages:
        parts.append((page.extract_text() or "").strip())
    return "\n".join([p for p in parts if p])

def chunk_text(text: str, max_chars: int = 1200, overlap: int = 150):
    text = re.sub(r"\s+", " ", text).strip()
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + max_chars, len(text))
        chunks.append(text[start:end])
        start = max(0, end - overlap)
        if end == len(text):
            break
    return chunks

@router.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported right now.")

    doc_id = str(uuid.uuid4())
    save_path = os.path.join(UPLOAD_DIR, f"{doc_id}_{file.filename}")

    contents = await file.read()
    with open(save_path, "wb") as f:
        f.write(contents)

    text = extract_pdf_text(save_path)
    if not text:
        raise HTTPException(status_code=400, detail="No text extracted. PDF might be scanned (needs OCR).")

    chunks = chunk_text(text)

    collection = get_collection("knowledgebot")

    ids = [f"{doc_id}_chunk_{i}" for i in range(len(chunks))]
    metadatas = [
        {"doc_id": doc_id, "source": file.filename, "chunk_index": i}
        for i in range(len(chunks))
    ]

    collection.add(ids=ids, documents=chunks, metadatas=metadatas)

    return {"message": "✅ Uploaded + indexed", "doc_id": doc_id, "chunks": len(chunks)}