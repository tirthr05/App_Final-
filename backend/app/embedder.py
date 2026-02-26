from sentence_transformers import SentenceTransformer

MODEL_NAME = "all-MiniLM-L6-v2"
_model = None


def get_embedder():
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model


def embed_texts(texts: list[str]) -> list[list[float]]:
    model = get_embedder()
    vecs = model.encode(texts, convert_to_numpy=True, normalize_embeddings=True)
    return vecs.tolist()


def embed_query(text: str) -> list[float]:
    return embed_texts([text])[0]
