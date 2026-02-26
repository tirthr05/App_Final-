from pypdf import PdfReader
import docx

from app.embedder import embed_texts
from app.vectorstore import upsert_chunks


def extract_text(filepath: str) -> list[tuple[int, str]]:
    """Returns list of (page_number, text). For non-PDF, page_number = 0."""
    lower = filepath.lower()

    if lower.endswith(".pdf"):
        reader = PdfReader(filepath)
        out = []
        for i, page in enumerate(reader.pages):
            txt = page.extract_text() or ""
            if not txt.strip():
                from app.ocr import ocr_pdf_to_text
                txt = ocr_pdf_to_text(filepath)
            out.append((i + 1, txt))
        return out

    if lower.endswith(".docx"):
        d = docx.Document(filepath)
        full = "\n".join([p.text for p in d.paragraphs])
        return [(0, full)]

    if lower.endswith(".txt"):
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            return [(0, f.read())]

    raise ValueError("Unsupported file type. Use PDF, DOCX, or TXT.")


def chunk_text(text: str, chunk_size: int = 900, overlap: int = 150) -> list[str]:
    text = " ".join(text.split())
    if not text.strip():
        return []

    chunks = []
    start = 0
    n = len(text)

    while start < n:
        end = min(n, start + chunk_size)
        chunks.append(text[start:end])
        if end == n:
            break
        start = max(0, end - overlap)

    return [c for c in chunks if c.strip()]


def ingest_document(doc_id: int, filename: str, filepath: str) -> int:
    pages = extract_text(filepath)

    ids: list[str] = []
    docs: list[str] = []
    metas: list[dict] = []

    for (page_no, page_text) in pages:
        for idx, chunk in enumerate(chunk_text(page_text)):
            chunk_id = f"{doc_id}::p{page_no}::c{idx}"
            ids.append(chunk_id)
            docs.append(chunk)
            metas.append({
                "doc_id": doc_id,
                "filename": filename,
                "page": page_no,
                "chunk": idx,
            })

    if not ids:
        return 0

    vectors = embed_texts(docs)
    upsert_chunks(ids=ids, embeddings=vectors, documents=docs, metadatas=metas)
    return len(ids)
