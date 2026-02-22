from fastapi import APIRouter
from app.chroma_client import get_collection

router = APIRouter()

@router.get("/ask")
def ask(q: str):
    collection = get_collection("knowledgebot")
    results = collection.query(query_texts=[q], n_results=3)

    docs = results["documents"][0]
    metas = results["metadatas"][0]

    return {
        "query": q,
        "top_answer": docs[0] if docs else None,
        "sources": metas
    }