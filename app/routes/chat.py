import os
from fastapi import APIRouter
from dotenv import load_dotenv
import chromadb
from openai import OpenAI

load_dotenv()

router = APIRouter()

# Chroma
chroma_client = chromadb.CloudClient(api_key=os.getenv("CHROMA_API_KEY"))
collection = chroma_client.get_collection("knowledgebot")

# OpenAI
openai_client = OpenAI()  # uses OPENAI_API_KEY from .env automatically

@router.get("/chat")
def chat(q: str):
    # 1) Retrieve top relevant chunks from Chroma
    results = collection.query(query_texts=[q], n_results=3)
    docs = results["documents"][0]
    metas = results["metadatas"][0]

    context = "\n\n".join([f"[Chunk {i+1}] {d}" for i, d in enumerate(docs)])

    # 2) Generate an answer using ONLY retrieved context (RAG)
    prompt = (
        "You are an internal company knowledge assistant.\n"
        "Answer the user's question using ONLY the context provided.\n"
        "If the answer is not in the context, say: "
        "\"I don't have that information in the uploaded documents yet.\"\n\n"
        f"Context:\n{context}\n\n"
        f"Question: {q}"
    )

    resp = openai_client.responses.create(
        model="gpt-4.1-mini",
        input=prompt
    )

    return {
        "query": q,
        "answer": resp.output_text,
        "sources": metas
    }