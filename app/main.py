from pathlib import Path
from dotenv import load_dotenv
import os

from fastapi import FastAPI

from app.routes.ask import router as ask_router
from app.routes.chat import router as chat_router
from app.routes.upload import router as upload_router
from app.auth.routes import router as auth_router

from app.db import Base, engine
from app import models  # ensures models are registered

# ✅ Load .env ONCE, before anything uses os.getenv()
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"  # App Dev/.env
load_dotenv(dotenv_path=ENV_PATH, override=True)

app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}

# ✅ Routers
app.include_router(ask_router)
app.include_router(chat_router)
app.include_router(upload_router)
app.include_router(auth_router)

# ✅ Create tables
Base.metadata.create_all(bind=engine)