import chromadb
from dotenv import load_dotenv
import os

load_dotenv()

api_key = os.getenv("CHROMA_API_KEY")

if not api_key:
    raise RuntimeError("CHROMA_API_KEY not found in environment")

client = chromadb.CloudClient(api_key=api_key)


collection = client.get_collection("knowledgebot")

# Ask a question
question = "What is the leave policy?"

results = collection.query(
    query_texts=[question],
    n_results=2
)

print("Top Matches:\n")

for i, doc in enumerate(results["documents"][0]):
    print(f"Match {i+1}:")
    print(doc)
    print("-" * 40)