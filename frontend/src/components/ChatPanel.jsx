import React, { useEffect, useMemo, useRef, useState } from "react";
import { TextField, IconButton, Typography, Slider, Button, Chip } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { api } from "../api/client";

export default function ChatPanel({ activeDocId, conversationId, onSources, onConvoMeta }) {
  const [messages, setMessages] = useState([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [topK, setTopK] = useState(5);

  const bottomRef = useRef(null);

  const title = useMemo(() => {
    const firstUser = messages.find(m => m.role === "user");
    return (firstUser?.content || "Conversation").slice(0, 32);
  }, [messages]);

  useEffect(() => {
    // save convo metadata whenever messages change
    if (messages.length > 0) {
      onConvoMeta?.({
        id: conversationId,
        title,
        updatedAt: Date.now(),
      });
    }
  }, [messages, conversationId, title, onConvoMeta]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    const text = q.trim();
    if (!text || busy) return;

    setQ("");
    setBusy(true);

    const next = [...messages, { role: "user", content: text }];
    setMessages(next);

    try {
      const payload = {
        question: text,
        top_k: topK,
        conversation_id: conversationId,
        history_k: 6,
      };
      if (activeDocId) payload.doc_id = activeDocId;

      const res = await api.post("/chat/query", payload);
      const answer = res.data?.answer || "No answer";
      const sources = res.data?.sources || [];

      setMessages((m) => [...m, { role: "bot", content: answer, sources }]);
      onSources?.(sources);
    } catch (e) {
      const msg = e?.response?.data?.detail || e.message || "Chat failed";
      setMessages((m) => [...m, { role: "bot", content: `Error: ${msg}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col h-[70vh]">
      {/* message area */}
      <div className="flex-1 overflow-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <Typography sx={{ fontWeight: 900 }}>Try these:</Typography>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                "Summarize the document",
                "List key points",
                "What are the main requirements?",
                "Find dates or deadlines",
              ].map((s) => (
                <Button key={s} size="small" variant="outlined" onClick={() => setQ(s)}>
                  {s}
                </Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`max-w-[85%] rounded-2xl border p-4 ${
              m.role === "user"
                ? "ml-auto border-white/15 bg-white/10"
                : "mr-auto border-white/10 bg-white/5"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <Typography sx={{ fontWeight: 800 }}>
                {m.role === "user" ? "You" : "Aurora"}
              </Typography>
              {m.role === "bot" && (
                <IconButton
                  size="small"
                  onClick={() => navigator.clipboard.writeText(m.content || "")}
                >
                  <ContentCopyIcon fontSize="small" />
                </IconButton>
              )}
            </div>

            <Typography sx={{ mt: 1, whiteSpace: "pre-wrap" }}>
              {m.content}
            </Typography>

            {m.role === "bot" && m.sources?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Chip size="small" label={`Sources: ${m.sources.length}`} variant="outlined" />
                {activeDocId && <Chip size="small" label={`Doc ID: ${activeDocId}`} variant="outlined" />}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* controls */}
      <div className="mt-3 rounded-2xl border border-white/10 bg-white/5 p-3">
        <div className="flex items-center justify-between gap-3">
          <Typography sx={{ fontWeight: 800, fontSize: 13, opacity: 0.85 }}>
            Top K: {topK}
          </Typography>
          <div className="w-52">
            <Slider
              value={topK}
              min={3}
              max={10}
              step={1}
              onChange={(e, v) => setTopK(v)}
            />
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <TextField
            fullWidth
            placeholder="Ask a question…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => (e.key === "Enter" ? send() : null)}
          />
          <IconButton onClick={send} disabled={busy || !q.trim()}>
            <SendIcon />
          </IconButton>
        </div>
      </div>
    </div>
  );
}