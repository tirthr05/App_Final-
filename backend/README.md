# Internal Knowledge Bot — Backend

RAG-powered internal document Q&A using FAISS + Ollama (fully local, free).

---

## Quick Start

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Set up your environment
```bash
# Copy the example env file
cp .env.example .env
```

Open `.env` and set your secret key:
```bash
# Generate a key
python -c "import secrets; print(secrets.token_hex(32))"
# Paste the output as SECRET_KEY in .env
```

### 3. Initialise the database
```bash
python -m app.init_db
```

### 4. Start Ollama (local LLM)
```bash
ollama serve
ollama pull llama3
```

### 5. Run the backend
```bash
uvicorn app.main:app --reload
```

Visit http://localhost:8000/docs for the interactive API docs.

---

## Project Structure

```
backend/
├── app/
│   ├── config.py          ← All env vars loaded here (single source of truth)
│   ├── main.py            ← FastAPI app entry point
│   ├── db.py              ← SQLAlchemy engine + session
│   ├── models.py          ← Database models
│   ├── security.py        ← JWT + password hashing
│   ├── embedder.py        ← Sentence transformer embeddings
│   ├── vectorstore.py     ← FAISS vector store
│   ├── ingest.py          ← Document parsing + chunking
│   ├── llm.py             ← Ollama LLM calls
│   ├── ocr.py             ← Optional OCR fallback
│   ├── init_db.py         ← DB schema initialisation
│   ├── routers/
│   │   ├── auth.py        ← /auth endpoints
│   │   ├── tokens.py      ← /tokens endpoints
│   │   ├── docs.py        ← /docs endpoints
│   │   ├── chat.py        ← /chat endpoints
│   │   └── admin.py       ← /admin endpoints
│   └── middleware/
│       └── rate_limit.py  ← Per-IP rate limiting
├── .env                   ← Your secrets (never commit this)
├── .env.example           ← Template (safe to commit)
├── .gitignore
└── requirements.txt
```

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SECRET_KEY` | ✅ Yes | — | JWT signing key. Generate with `secrets.token_hex(32)` |
| `OLLAMA_BASE_URL` | No | `http://127.0.0.1:11434` | Ollama server URL |
| `OLLAMA_MODEL` | No | `llama3` | Ollama model name |
| `ALLOWED_ORIGINS` | No | `*` | CORS origins (comma-separated) |
| `DATABASE_URL` | No | `sqlite:///./data/app.db` | SQLAlchemy DB URL |
| `MAX_UPLOAD_MB` | No | `20` | Max file upload size in MB |
