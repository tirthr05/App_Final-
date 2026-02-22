import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI()  # reads OPENAI_API_KEY from env by default :contentReference[oaicite:1]{index=1}

resp = client.responses.create(
    model="gpt-4.1-mini",
    input="Say 'OK' if you can read this."
)

print(resp.output_text)