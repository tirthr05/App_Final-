import chromadb
from dotenv import load_dotenv
import os

load_dotenv()

api_key = os.getenv("CHROMA_API_KEY")

if not api_key:
    raise RuntimeError("CHROMA_API_KEY not found in environment")

client = chromadb.CloudClient(api_key=api_key)

collection = client.get_or_create_collection("knowledgebot")

docs = [
    {
        "id": "hr_policy_001",
        "text": "Leave Policy: Employees can request leave using the HR portal. Sick leave requires a note after 3 days.",
        "meta": {"category": "HR", "source": "dummy"}
    },
    {
        "id": "it_policy_001",
        "text": "IT Policy: Do not share passwords. Use MFA for all company accounts. Report phishing emails to IT.",
        "meta": {"category": "IT", "source": "dummy"}
    },
    {
        "id": "payroll_001",
        "text": "Payroll: Salaries are deposited bi-weekly on Friday. Payroll cutoff is every Monday at 5 PM.",
        "meta": {"category": "Payroll", "source": "dummy"}
    }
]

collection.add(
    ids=[d["id"] for d in docs],
    documents=[d["text"] for d in docs],
    metadatas=[d["meta"] for d in docs]
)

print("✅ Dummy documents inserted into Chroma!")