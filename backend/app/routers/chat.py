"""
chat.py — Chat query endpoint with conversation history and optional streaming.
"""
import json
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.db import get_db, SessionLocal
from app.models import ChatLog
from app.routers.auth import get_current_user
from app.embedder import embed_query
from app.vectorstore import search
from app.llm import answer_with_context, stream_answer_with_context

router = APIRouter()


class ChatIn(BaseModel):
    question: str
    top_k: int = 5
    doc_id: Optional[int] = None
    filename: Optional[str] = None
    conversation_id: Optional[str] = None
    history_k: int = 4
    stream: bool = False


def _build_sources(metas: List[Dict[str, Any]], base_url: str) -> List[Dict[str, Any]]:
    sources: List[Dict[str, Any]] = []
    for m in metas:
        if not m:
            continue
        doc_id = m.get("doc_id")
        filename = m.get("filename")
        file_url = (
            f"{base_url}/uploads/{doc_id}/{filename}"
            if doc_id is not None and filename
            else None
        )
        sources.append({
            "filename": filename,
            "page": m.get("page"),
            "chunk": m.get("chunk"),
            "chunk_id": m.get("chunk_id"),
            "doc_id": doc_id,
            "file_url": file_url,
        })
    return sources


def _save_chat_log(
    db_session,
    user_id: int,
    question: str,
    answer: str,
    sources: List[Dict[str, Any]],
    conversation_id: Optional[str],
):
    try:
        log = ChatLog(
            user_id=user_id,
            question=question,
            answer=answer,
            sources=json.dumps(sources, ensure_ascii=False),
            conversation_id=conversation_id,
        )
        db_session.add(log)
        db_session.commit()
    except Exception:
        db_session.rollback()


@router.post("/query")
def chat_query(
    payload: ChatIn,
    request: Request,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    q = payload.question.strip()
    if not q:
        return {"answer": "Please type a question.", "sources": [], "links": {}}

    base_url = str(request.base_url).rstrip("/")

    # ── Conversation history ───────────────────────────────────────────────
    history: List[Dict[str, str]] = []
    if payload.conversation_id:
        k = max(0, min(payload.history_k, 10))
        if k > 0:
            prev = (
                db.query(ChatLog)
                .filter(
                    ChatLog.user_id == user.id,
                    ChatLog.conversation_id == payload.conversation_id,
                )
                .order_by(ChatLog.created_at.desc())
                .limit(k)
                .all()
            )
            for p in reversed(prev):
                history.append({"q": p.question, "a": p.answer})

    # ── Embed + search ─────────────────────────────────────────────────────
    q_vec = embed_query(q)
    res = search(
        q_vec,
        top_k=max(1, min(payload.top_k, 10)),
        doc_id=payload.doc_id,
        filename=payload.filename,
    )

    contexts: List[str] = res.get("documents", [[]])[0]
    metas: List[Dict[str, Any]] = res.get("metadatas", [[]])[0]
    sources = _build_sources(metas, base_url)

    links = {
        "api_docs": f"{base_url}/docs",
        "health": f"{base_url}/health",
        "uploads_base": f"{base_url}/uploads",
    }

    # ── Streaming response ─────────────────────────────────────────────────
    if payload.stream:
        user_id = user.id
        conversation_id = payload.conversation_id

        def gen():
            collected: List[str] = []
            try:
                for chunk in stream_answer_with_context(q, contexts, history=history):
                    collected.append(chunk)
                    yield chunk
            finally:
                # Save log after stream completes (even on client disconnect)
                full_answer = "".join(collected)
                if full_answer:
                    save_db = SessionLocal()
                    try:
                        _save_chat_log(save_db, user_id, q, full_answer, sources, conversation_id)
                    finally:
                        save_db.close()

        return StreamingResponse(gen(), media_type="text/plain")

    # ── Normal response ────────────────────────────────────────────────────
    answer = answer_with_context(q, contexts, history=history)
    _save_chat_log(db, user.id, q, answer, sources, payload.conversation_id)

    return {"answer": answer, "sources": sources, "links": links}
