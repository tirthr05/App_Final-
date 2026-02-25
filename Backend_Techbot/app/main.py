import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.middleware.rate_limit import RateLimitMiddleware
from app.routers import auth, docs, chat, admin, tokens

# Ensure folders exist before mounting StaticFiles
os.makedirs("uploads", exist_ok=True)
os.makedirs("data", exist_ok=True)

app = FastAPI(title="Internal Knowledge Bot (FAISS + Local, Free)")

# Rate limiting
app.add_middleware(
    RateLimitMiddleware,
    default_limit=120,
    window_seconds=60,
    path_limits={
        "/chat/query": 30,    # 30 req/min per IP
        "/docs/upload": 10,   # 10 req/min per IP
        "/auth/login": 20,
    },
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten later to your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Routers
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(tokens.router, prefix="/tokens", tags=["tokens"])
app.include_router(docs.router, prefix="/docs", tags=["docs"])
app.include_router(chat.router, prefix="/chat", tags=["chat"])
app.include_router(admin.router, prefix="/admin", tags=["admin"])

@app.get("/")
def root():
    return {"message": "Backend is running ✅", "docs": "/docs", "health": "/health"}

@app.get("/health")
def health():
    return {"status": "ok"}