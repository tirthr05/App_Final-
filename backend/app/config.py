"""
config.py — Single source of truth for all environment variables.
All other modules import from here instead of calling os.environ directly.
Set these in your .env file (see .env.example).
"""
import os
import warnings
from pathlib import Path
from dotenv import load_dotenv

# File lives at: backend/app/config.py
# .env lives at: backend/.env
# So we go up ONE level from app/ to reach backend/
BASE_DIR = Path(__file__).resolve().parent.parent  # → backend/
load_dotenv(dotenv_path=BASE_DIR / ".env", override=True)

# ── Debug prints (remove once confirmed working) ───────────────────────────────
print(f"[config] Loading .env from: {BASE_DIR / '.env'}")
print(f"[config] .env exists: {(BASE_DIR / '.env').exists()}")

# ── Security ───────────────────────────────────────────────────────────────────
SECRET_KEY: str = os.environ.get("SECRET_KEY", "")

if not SECRET_KEY:
    warnings.warn(
        "\n\n  ⚠️  SECRET_KEY is not set!\n"
        "  Generate one with: python -c \"import secrets; print(secrets.token_hex(32))\"\n"
        "  Then add it to your .env file as: SECRET_KEY=your_value_here\n",
        stacklevel=2,
    )
    SECRET_KEY = "INSECURE-FALLBACK-SET-SECRET-KEY-IN-ENV"

print(f"[config] SECRET_KEY loaded: {'YES ✅' if SECRET_KEY != 'INSECURE-FALLBACK-SET-SECRET-KEY-IN-ENV' else 'NO ❌'}")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", 60 * 24))

# ── Database ───────────────────────────────────────────────────────────────────
DATABASE_URL: str = os.environ.get("DATABASE_URL", "sqlite:///./data/app.db")

# ── Ollama / LLM ───────────────────────────────────────────────────────────────
OLLAMA_BASE_URL: str = os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL: str = os.environ.get("OLLAMA_MODEL", "llama3.2")

print(f"[config] OLLAMA_MODEL: {OLLAMA_MODEL}")

# ── CORS ───────────────────────────────────────────────────────────────────────
ALLOWED_ORIGINS: list[str] = os.environ.get("ALLOWED_ORIGINS", "*").split(",")

# ── File storage ───────────────────────────────────────────────────────────────
DATA_DIR: str = os.environ.get("DATA_DIR", "data")
UPLOADS_DIR: str = os.environ.get("UPLOADS_DIR", "uploads")

FAISS_INDEX_PATH: str = os.path.join(DATA_DIR, "faiss.index")
FAISS_META_PATH: str = os.path.join(DATA_DIR, "faiss_meta.json")
FAISS_EMBED_PATH: str = os.path.join(DATA_DIR, "faiss_embeddings.npy")

# ── Upload limits ──────────────────────────────────────────────────────────────
MAX_UPLOAD_MB: int = int(os.environ.get("MAX_UPLOAD_MB", 20))
MAX_UPLOAD_BYTES: int = MAX_UPLOAD_MB * 1024 * 1024