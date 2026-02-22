import os
import chromadb
from fastapi import HTTPException

def get_chroma_client():
    api_key = os.getenv("CHROMA_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="CHROMA_API_KEY missing")

    tenant = os.getenv("CHROMA_TENANT")      # optional
    database = os.getenv("CHROMA_DATABASE")  # optional

    try:
        if tenant and database:
            return chromadb.CloudClient(api_key=api_key, tenant=tenant, database=database)
        return chromadb.CloudClient(api_key=api_key)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chroma client init failed: {str(e)}")

def get_collection(name: str = "knowledgebot"):
    try:
        client = get_chroma_client()
        # Use get_or_create to avoid “collection not found” issues
        return client.get_or_create_collection(name)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chroma collection failed: {str(e)}")