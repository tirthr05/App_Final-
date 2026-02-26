"""
llm.py — Ollama LLM integration (non-streaming + streaming).
OLLAMA_BASE_URL and OLLAMA_MODEL are loaded from the environment via config.py.
"""
import json
import requests
from typing import List, Dict, Optional, Generator

from app.config import OLLAMA_BASE_URL, OLLAMA_MODEL


def _build_prompt(
    question: str,
    contexts: List[str],
    history: Optional[List[Dict[str, str]]] = None,
) -> str:
    context_block = "\n\n---\n\n".join(contexts[:6])

    history_block = ""
    if history:
        turns = []
        for h in history[-6:]:
            q = (h.get("q") or "").strip()
            a = (h.get("a") or "").strip()
            if q and a:
                turns.append(f"User: {q}\nAssistant: {a}")
        if turns:
            history_block = "\n\nCHAT HISTORY:\n" + "\n\n".join(turns) + "\n"

    return (
        "You are an internal company knowledge assistant.\n"
        "Answer ONLY using the provided CONTEXT.\n"
        'If context doesn\'t contain the answer, say: "I don\'t know based on the provided documents.".\n'
        "Be concise.\n"
        f"{history_block}\n"
        f"CONTEXT:\n{context_block}\n\n"
        f"QUESTION: {question}\n\n"
        "ANSWER:"
    )


def answer_with_context(
    question: str,
    contexts: List[str],
    history: Optional[List[Dict[str, str]]] = None,
) -> str:
    if not contexts:
        return "I couldn't find relevant information in the uploaded documents."

    prompt = _build_prompt(question, contexts, history)
    try:
        r = requests.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False},
            timeout=120,
        )
        r.raise_for_status()
        return (r.json().get("response") or "").strip() or "No response from local model."
    except requests.exceptions.ConnectionError:
        return "Ollama is not running. Start Ollama and try again."
    except Exception as e:
        return f"LLM error: {e}"


def stream_answer_with_context(
    question: str,
    contexts: List[str],
    history: Optional[List[Dict[str, str]]] = None,
) -> Generator[str, None, None]:
    if not contexts:
        yield "I couldn't find relevant information in the uploaded documents."
        return

    prompt = _build_prompt(question, contexts, history)

    try:
        with requests.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": True},
            stream=True,
            timeout=120,
        ) as r:
            r.raise_for_status()
            for line in r.iter_lines(decode_unicode=True):
                if not line:
                    continue
                data = json.loads(line)
                chunk = data.get("response", "")
                if chunk:
                    yield chunk
                if data.get("done"):
                    break
    except requests.exceptions.ConnectionError:
        yield "Ollama is not running. Start Ollama and try again."
    except Exception as e:
        yield f"LLM error: {e}"
