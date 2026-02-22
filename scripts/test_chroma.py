import chromadb
from dotenv import load_dotenv
import os

load_dotenv()

api_key = os.getenv("CHROMA_API_KEY")

if not api_key:
    raise RuntimeError("CHROMA_API_KEY not found in environment")

client = chromadb.CloudClient(api_key=api_key)

collection = client.get_or_create_collection("knowledgebot")

collection.add(
    ids=["doc1"],
    documents=["Hello Chroma! This is a connection test."]
)

print("✅ Connected successfully!")