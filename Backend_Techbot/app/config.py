import os

DATA_DIR = "data"
UPLOADS_DIR = "uploads"

FAISS_INDEX_PATH = os.path.join(DATA_DIR, "faiss.index")
FAISS_META_PATH = os.path.join(DATA_DIR, "faiss_meta.json")

# If you use Ollama later:
OLLAMA_BASE_URL = "http://127.0.0.1:11434"
OLLAMA_MODEL = "llama3"