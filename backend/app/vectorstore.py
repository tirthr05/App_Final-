"""
vectorstore.py — FAISS-based vector store with metadata.
File paths are loaded from config.py.
Embeddings are stored in a separate .npy file to keep the JSON metadata lean.
"""
import os
import json
from typing import Any, Dict, List, Optional, Tuple

import faiss
import numpy as np

from app.config import FAISS_INDEX_PATH, FAISS_META_PATH, FAISS_EMBED_PATH

_index = None
_meta: List[Dict[str, Any]] = []
_embeddings: Optional[np.ndarray] = None  # Shape: (N, dim)


def _ensure_dirs():
    os.makedirs(os.path.dirname(FAISS_INDEX_PATH), exist_ok=True)


def _load():
    global _index, _meta, _embeddings
    _ensure_dirs()

    _index = faiss.read_index(FAISS_INDEX_PATH) if os.path.exists(FAISS_INDEX_PATH) else None

    if os.path.exists(FAISS_META_PATH):
        with open(FAISS_META_PATH, "r", encoding="utf-8") as f:
            _meta[:] = json.load(f)
    else:
        _meta[:] = []

    if os.path.exists(FAISS_EMBED_PATH) and _meta:
        _embeddings = np.load(FAISS_EMBED_PATH)
    else:
        _embeddings = None


def _save():
    _ensure_dirs()

    if _index is not None:
        faiss.write_index(_index, FAISS_INDEX_PATH)

    # Save metadata WITHOUT embedding field to keep JSON lean
    meta_to_save = [{k: v for k, v in row.items() if k != "embedding"} for row in _meta]
    with open(FAISS_META_PATH, "w", encoding="utf-8") as f:
        json.dump(meta_to_save, f, ensure_ascii=False, indent=2)

    if _embeddings is not None and len(_embeddings) > 0:
        np.save(FAISS_EMBED_PATH, _embeddings)


def init_index(dim: int):
    global _index
    if _index is None:
        _index = faiss.IndexFlatIP(dim)
    return _index


def _normalize_metadata(m: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(m or {})
    out.setdefault("doc_id", None)
    out.setdefault("filename", None)
    out.setdefault("page", None)
    out.setdefault("chunk", None)
    return out


def upsert_chunks(
    ids: List[str],
    embeddings: List[List[float]],
    documents: List[str],
    metadatas: List[Dict[str, Any]],
):
    global _meta, _index, _embeddings

    if not embeddings:
        return

    if _index is None:
        _load()

    vectors = np.array(embeddings, dtype="float32")
    dim = vectors.shape[1]
    init_index(dim)

    start = len(_meta)
    _index.add(vectors)

    if _embeddings is None or len(_embeddings) == 0:
        _embeddings = vectors
    else:
        _embeddings = np.vstack([_embeddings, vectors])

    for i in range(len(vectors)):
        md = _normalize_metadata(metadatas[i] if i < len(metadatas) else {})
        _meta.append({
            "vector_id": start + i,
            "id": ids[i],
            "text": documents[i],
            "metadata": md,
        })

    _save()


def _get_embedding(idx: int) -> Optional[np.ndarray]:
    if _embeddings is not None and idx < len(_embeddings):
        return _embeddings[idx]
    return None


def _filtered_candidates(
    doc_id: Optional[int], filename: Optional[str]
) -> List[Tuple[int, Dict[str, Any]]]:
    filename_lower = filename.lower() if filename else None
    out = []
    for i, row in enumerate(_meta):
        md = row.get("metadata", {})
        if doc_id is not None and md.get("doc_id") != doc_id:
            continue
        if filename_lower and (md.get("filename") or "").lower() != filename_lower:
            continue
        out.append((i, row))
    return out


def search(
    query_embedding: List[float],
    top_k: int = 5,
    doc_id: Optional[int] = None,
    filename: Optional[str] = None,
) -> Dict[str, Any]:
    global _index, _meta

    if _index is None:
        _load()

    if not _meta:
        return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

    # ── No filters: use FAISS fast path ────────────────────────────────────
    if doc_id is None and not filename and _index is not None and _index.ntotal > 0:
        q = np.array([query_embedding], dtype="float32")
        distances, indices = _index.search(q, top_k)

        docs, metas = [], []
        for idx in indices[0]:
            if idx < 0 or idx >= len(_meta):
                continue
            docs.append(_meta[idx]["text"])
            m = _normalize_metadata(_meta[idx].get("metadata", {}))
            m["chunk_id"] = _meta[idx].get("id")
            metas.append(m)

        return {"documents": [docs], "metadatas": [metas], "distances": distances.tolist()}

    # ── Filtered search: brute-force cosine over subset ────────────────────
    candidates = _filtered_candidates(doc_id, filename)
    if not candidates:
        return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

    q = np.array(query_embedding, dtype="float32")
    q_norm = q / (np.linalg.norm(q) + 1e-12)

    sims: List[Tuple[float, Dict[str, Any]]] = []
    for meta_idx, row in candidates:
        v = _get_embedding(meta_idx)
        if v is None:
            continue
        v_norm = v / (np.linalg.norm(v) + 1e-12)
        sims.append((float(np.dot(q_norm, v_norm)), row))

    sims.sort(key=lambda x: x[0], reverse=True)
    top = sims[:top_k]

    docs, metas, dists = [], [], []
    for score, row in top:
        docs.append(row["text"])
        m = _normalize_metadata(row.get("metadata", {}))
        m["chunk_id"] = row.get("id")
        metas.append(m)
        dists.append(score)

    return {"documents": [docs], "metadatas": [metas], "distances": [dists]}


def rebuild_index_from_meta():
    global _index, _embeddings

    if not _meta or _embeddings is None or len(_embeddings) == 0:
        _index = None
        _embeddings = None
        for p in [FAISS_INDEX_PATH, FAISS_EMBED_PATH]:
            if os.path.exists(p):
                os.remove(p)
        _save()
        return

    dim = _embeddings.shape[1]
    _index = faiss.IndexFlatIP(dim)
    _index.add(_embeddings)
    _save()


def delete_doc_vectors(doc_id: int):
    global _meta, _embeddings

    if _index is None:
        _load()

    keep_indices = [
        i for i, row in enumerate(_meta)
        if row.get("metadata", {}).get("doc_id") != doc_id
    ]

    _meta = [_meta[i] for i in keep_indices]

    if _embeddings is not None and len(_embeddings) > 0:
        _embeddings = _embeddings[keep_indices] if keep_indices else np.empty((0,), dtype="float32")

    for i, row in enumerate(_meta):
        row["vector_id"] = i

    rebuild_index_from_meta()


def count_chunks_for_doc(doc_id: int) -> int:
    if _index is None:
        _load()
    return sum(1 for row in _meta if row.get("metadata", {}).get("doc_id") == doc_id)
