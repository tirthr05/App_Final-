import os
import re
from dotenv import load_dotenv
from pypdf import PdfReader
import chromadb

load_dotenv()

def extract_pdf_text(pdf_path: str) -> str:
    reader = PdfReader(pdf_path)
    parts = []
    for page in reader.pages:
        parts.append((page.extract_text() or "").strip())
    return "\n".join([p for p in parts if p])

def chunk_text(text: str, max_chars: int = 1200, overlap: int = 150):
    # Clean whitespace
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

if __name__ == "__main__":
    pdf_path = "data/policy.pdf"   # ✅ change to your file name
    doc_id = "policy_001"          # ✅ any unique id for this document

    api_key = os.getenv("CHROMA_API_KEY")
    if not api_key:
        raise RuntimeError("CHROMA_API_KEY missing in .env")

    client = chromadb.CloudClient(api_key=api_key)
    collection = client.get_or_create_collection("knowledgebot")

    text = extract_pdf_text(pdf_path)
    if not text:
        raise RuntimeError("No text extracted (PDF might be scanned image).")

    chunks = chunk_text(text)

    ids = [f"{doc_id}_chunk_{i}" for i in range(len(chunks))]
    metadatas = [
        {"doc_id": doc_id, "source": os.path.basename(pdf_path), "chunk_index": i}
        for i in range(len(chunks))
    ]

    collection.add(ids=ids, documents=chunks, metadatas=metadatas)

    print(f"✅ Ingested {len(chunks)} chunks from {pdf_path} into Chroma.")