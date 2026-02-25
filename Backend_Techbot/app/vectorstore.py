import os
import json
from typing import Any, Dict, List, Optional, Tuple

import faiss
import numpy as np

INDEX_PATH = "data/faiss.index"
META_PATH = "data/faiss_meta.json"

_index = None
_meta: List[Dict[str, Any]] = []

def _ensure_dirs():
    os.makedirs(os.path.dirname(INDEX_PATH), exist_ok=True)

def _load():
    global _index, _meta
    _ensure_dirs()

    _index = faiss.read_index(INDEX_PATH) if os.path.exists(INDEX_PATH) else None
    if os.path.exists(META_PATH):
        with open(META_PATH, "r", encoding="utf-8") as f:
            _meta[:] = json.load(f)
    else:
        _meta[:] = []

def _save():
    _ensure_dirs()
    if _index is not None:
        faiss.write_index(_index, INDEX_PATH)
    with open(META_PATH, "w", encoding="utf-8") as f:
        json.dump(_meta, f, ensure_ascii=False, indent=2)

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

def upsert_chunks(ids: List[str], embeddings: List[List[float]], documents: List[str], metadatas: List[Dict[str, Any]]):
    global _meta, _index

    if not embeddings:
        return

    if _index is None:
        _load()

    vectors = np.array(embeddings, dtype="float32")
    dim = vectors.shape[1]
    idx = init_index(dim)

    start = len(_meta)
    idx.add(vectors)

    for i in range(len(vectors)):
        md = _normalize_metadata(metadatas[i] if i < len(metadatas) else {})
        _meta.append({
            "vector_id": start + i,
            "id": ids[i],
            "text": documents[i],
            "embedding": embeddings[i],   # store embedding for rebuild + filtered search
            "metadata": md,
        })

    _save()

def _filtered_candidates(doc_id: Optional[int], filename: Optional[str]) -> List[Dict[str, Any]]:
    if doc_id is None and not filename:
        return _meta

    filename_lower = filename.lower() if filename else None
    out = []
    for row in _meta:
        md = row.get("metadata", {})
        if doc_id is not None and md.get("doc_id") != doc_id:
            continue
        if filename_lower and (md.get("filename") or "").lower() != filename_lower:
            continue
        out.append(row)
    return out

def search(query_embedding: List[float], top_k: int = 5, doc_id: Optional[int] = None, filename: Optional[str] = None):
    global _index, _meta

    if _index is None:
        _load()

    if not _meta:
        return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

    # No filters -> use FAISS fast path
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

    # Filtered search -> brute cosine
    candidates = _filtered_candidates(doc_id, filename)
    if not candidates:
        return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

    q = np.array(query_embedding, dtype="float32")
    q_norm = q / (np.linalg.norm(q) + 1e-12)

    sims: List[Tuple[float, Dict[str, Any]]] = []
    for row in candidates:
        v = np.array(row["embedding"], dtype="float32")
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
    global _index
    if not _meta:
        _index = None
        if os.path.exists(INDEX_PATH):
            os.remove(INDEX_PATH)
        _save()
        return

    dim = len(_meta[0]["embedding"])
    _index = faiss.IndexFlatIP(dim)
    vectors = np.array([row["embedding"] for row in _meta], dtype="float32")
    _index.add(vectors)
    _save()

def delete_doc_vectors(doc_id: int):
    global _meta
    if _index is None:
        _load()
    _meta = [row for row in _meta if row.get("metadata", {}).get("doc_id") != doc_id]
    rebuild_index_from_meta()

def count_chunks_for_doc(doc_id: int) -> int:
    if _index is None:
        _load()
    return sum(1 for row in _meta if row.get("metadata", {}).get("doc_id") == doc_id)