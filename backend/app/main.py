"""
main.py — FastAPI application entry point.
All configuration is loaded from environment variables via config.py.
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import ALLOWED_ORIGINS, UPLOADS_DIR, DATA_DIR
from app.middleware.rate_limit import RateLimitMiddleware
from app.routers import auth, docs, chat, admin, tokens

# Ensure required folders exist before mounting StaticFiles
os.makedirs(UPLOADS_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

app = FastAPI(
    title="Internal Knowledge Bot",
    description="RAG-powered internal document Q&A using FAISS + Ollama.",
    version="1.0.0",
)

# ── Rate limiting ──────────────────────────────────────────────────────────────
app.add_middleware(
    RateLimitMiddleware,
    default_limit=120,
    window_seconds=60,
    path_limits={
        "/chat/query":     30,   # 30 req/min per IP
        "/docs/upload":    10,   # 10 req/min per IP
        "/auth/login":     20,   # 20 req/min per IP
        "/auth/register":   5,   # 5 req/min per IP
        "/tokens/refresh": 20,   # 20 req/min per IP
    },
)

# ── CORS ───────────────────────────────────────────────────────────────────────
# Set ALLOWED_ORIGINS=https://yourfrontend.com in .env for production
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Static file serving ────────────────────────────────────────────────────────
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")

# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(auth.router,   prefix="/auth",   tags=["auth"])
app.include_router(tokens.router, prefix="/tokens", tags=["tokens"])
app.include_router(docs.router,   prefix="/docs",   tags=["docs"])
app.include_router(chat.router,   prefix="/chat",   tags=["chat"])
app.include_router(admin.router,  prefix="/admin",  tags=["admin"])


@app.get("/", tags=["health"])
def root():
    return {"message": "Backend is running ✅", "docs": "/docs", "health": "/health"}


@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}
