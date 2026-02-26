import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Slider } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import AddIcon from "@mui/icons-material/Add";
import LogoutIcon from "@mui/icons-material/Logout";
import RefreshIcon from "@mui/icons-material/Refresh";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { api } from "../api/client";
import { clearToken, getRole } from "../auth/auth";
import UploadDialog from "../components/UploadDialog";
import SourcesDrawer from "../components/SourcesDrawer";

/* ─── Google Fonts injection ─────────────────────────────────────────── */
if (!document.getElementById("aurora-fonts")) {
  const fontLink = document.createElement("link");
  fontLink.id = "aurora-fonts";
  fontLink.rel = "stylesheet";
  fontLink.href =
    "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap";
  document.head.appendChild(fontLink);
}

function makeConversationId() {
  return `c_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

const statusColor = (s) => {
  if (s === "INDEXED") return "#4ade80";
  if (s === "PROCESSING") return "#fb923c";
  if (s === "FAILED") return "#f87171";
  return "#94a3b8";
};

const S = {
  root: {
    display: "flex", height: "100vh", width: "100vw",
    overflow: "hidden", background: "#080a0f",
    fontFamily: "'DM Sans', sans-serif", position: "relative",
  },
  blob1: {
    position: "fixed", top: -120, left: -120,
    width: 500, height: 500, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)",
    pointerEvents: "none", zIndex: 0,
  },
  blob2: {
    position: "fixed", top: "30%", right: -100,
    width: 400, height: 400, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(34,211,238,0.10) 0%, transparent 70%)",
    pointerEvents: "none", zIndex: 0,
  },
  blob3: {
    position: "fixed", bottom: -80, left: "40%",
    width: 350, height: 350, borderRadius: "50%",
    background: "radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)",
    pointerEvents: "none", zIndex: 0,
  },
  sidebar: {
    width: 260, minWidth: 260, height: "100vh",
    display: "flex", flexDirection: "column",
    borderRight: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(10,12,20,0.85)", backdropFilter: "blur(20px)",
    zIndex: 10, overflow: "hidden",
  },
  sidebarTop: {
    padding: "28px 20px 16px",
    borderBottom: "1px solid rgba(255,255,255,0.05)",
  },
  brand: { display: "flex", alignItems: "center", gap: 10, marginBottom: 20 },
  brandGem: {
    width: 32, height: 32,
    background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
    borderRadius: 10,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 16, flexShrink: 0,
    boxShadow: "0 0 20px rgba(139,92,246,0.4)",
  },
  brandName: {
    fontFamily: "'DM Serif Display', serif",
    fontSize: 18, color: "#f1f5f9", letterSpacing: "-0.3px",
  },
  brandSub: {
    fontSize: 10, color: "#64748b", letterSpacing: "0.08em",
    textTransform: "uppercase", marginTop: -2,
  },
  newChatBtn: {
    width: "100%", padding: "9px 14px", borderRadius: 10,
    border: "1px solid rgba(139,92,246,0.35)",
    background: "rgba(139,92,246,0.12)", color: "#c4b5fd",
    fontSize: 13, fontWeight: 500, cursor: "pointer",
    display: "flex", alignItems: "center", gap: 7,
    transition: "all 0.2s", fontFamily: "'DM Sans', sans-serif",
  },
  sectionLabel: {
    fontSize: 10, fontWeight: 600, color: "#475569",
    letterSpacing: "0.1em", textTransform: "uppercase",
    padding: "16px 20px 8px",
  },
  scrollArea: { overflowY: "auto", padding: "0 10px", scrollbarWidth: "none" },
  docItem: (active) => ({
    padding: "9px 12px", borderRadius: 9, cursor: "pointer", marginBottom: 3,
    background: active ? "rgba(139,92,246,0.18)" : "transparent",
    border: `1px solid ${active ? "rgba(139,92,246,0.4)" : "transparent"}`,
    transition: "all 0.15s", display: "flex", alignItems: "center", gap: 9,
  }),
  docName: {
    fontSize: 13, color: "#e2e8f0", fontWeight: 500,
    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1,
  },
  docDot: (status) => ({
    width: 6, height: 6, borderRadius: "50%",
    background: statusColor(status), flexShrink: 0,
    boxShadow: `0 0 6px ${statusColor(status)}`,
  }),
  convoItem: (active) => ({
    padding: "8px 12px", borderRadius: 9, cursor: "pointer", marginBottom: 3,
    background: active ? "rgba(255,255,255,0.07)" : "transparent",
    border: `1px solid ${active ? "rgba(255,255,255,0.1)" : "transparent"}`,
    transition: "all 0.15s",
  }),
  convoTitle: {
    fontSize: 13, color: "#cbd5e1", fontWeight: 500,
    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
  },
  convoDate: { fontSize: 11, color: "#475569", marginTop: 2 },
  sidebarBottom: {
    padding: "12px 10px", borderTop: "1px solid rgba(255,255,255,0.05)",
    display: "flex", flexDirection: "column", gap: 2,
  },
  bottomBtn: {
    padding: "9px 12px", borderRadius: 9,
    border: "none", background: "transparent",
    color: "#64748b", fontSize: 13, fontWeight: 500,
    cursor: "pointer", display: "flex", alignItems: "center", gap: 9,
    transition: "all 0.15s", fontFamily: "'DM Sans', sans-serif",
    width: "100%", textAlign: "left",
  },
  main: {
    flex: 1, display: "flex", flexDirection: "column",
    height: "100vh", overflow: "hidden", position: "relative", zIndex: 1,
  },
  topBar: {
    padding: "16px 28px",
    borderBottom: "1px solid rgba(255,255,255,0.05)",
    display: "flex", alignItems: "center", justifyContent: "space-between",
    background: "rgba(8,10,15,0.6)", backdropFilter: "blur(10px)", flexShrink: 0,
  },
  topBarTitle: {
    fontFamily: "'DM Serif Display', serif", fontSize: 20, color: "#f1f5f9",
  },
  topBarMeta: {
    fontSize: 12, color: "#475569", marginTop: 3,
    display: "flex", alignItems: "center", gap: 6,
  },
  topBarRight: { display: "flex", alignItems: "center", gap: 8 },
  topBtn: {
    padding: "7px 14px", borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    color: "#94a3b8", fontSize: 12, cursor: "pointer",
    display: "flex", alignItems: "center", gap: 6,
    transition: "all 0.15s", fontFamily: "'DM Sans', sans-serif",
  },
  messagesWrap: {
    flex: 1, overflowY: "auto", padding: "32px 40px",
    scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.05) transparent",
  },
  emptyState: {
    display: "flex", flexDirection: "column", alignItems: "center",
    justifyContent: "center", height: "100%", gap: 24,
  },
  emptyIcon: {
    width: 64, height: 64,
    background: "linear-gradient(135deg, rgba(139,92,246,0.3), rgba(6,182,212,0.3))",
    borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 28, boxShadow: "0 0 40px rgba(139,92,246,0.2)",
  },
  emptyTitle: {
    fontFamily: "'DM Serif Display', serif",
    fontSize: 28, color: "#f1f5f9", textAlign: "center",
  },
  emptySubtitle: { fontSize: 14, color: "#475569", textAlign: "center", maxWidth: 340 },
  suggestionGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, maxWidth: 480 },
  suggestionBtn: {
    padding: "12px 16px", borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.07)",
    background: "rgba(255,255,255,0.03)", color: "#94a3b8",
    fontSize: 13, cursor: "pointer", textAlign: "left",
    transition: "all 0.2s", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.4,
  },
  msgRow: (role) => ({
    display: "flex",
    justifyContent: role === "user" ? "flex-end" : "flex-start",
    marginBottom: 20,
  }),
  msgBubble: (role) => ({
    maxWidth: "72%", padding: "14px 18px",
    borderRadius: role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
    background: role === "user"
      ? "linear-gradient(135deg, rgba(139,92,246,0.35), rgba(79,70,229,0.35))"
      : "rgba(255,255,255,0.05)",
    border: role === "user"
      ? "1px solid rgba(139,92,246,0.4)"
      : "1px solid rgba(255,255,255,0.07)",
    backdropFilter: "blur(10px)", position: "relative",
  }),
  msgLabel: {
    fontSize: 11, fontWeight: 600, letterSpacing: "0.06em",
    textTransform: "uppercase", color: "#64748b", marginBottom: 6,
  },
  msgText: { fontSize: 14, color: "#e2e8f0", lineHeight: 1.65, whiteSpace: "pre-wrap" },
  inputWrap: {
    padding: "16px 40px 24px", flexShrink: 0,
    background: "linear-gradient(to top, rgba(8,10,15,0.98) 60%, transparent)",
  },
  inputBox: {
    borderRadius: 16, border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.04)", backdropFilter: "blur(20px)",
    padding: "14px 16px", transition: "box-shadow 0.3s, border-color 0.3s",
  },
  sliderRow: {
    display: "flex", alignItems: "center", gap: 12,
    marginBottom: 10, padding: "0 2px",
  },
  sliderLabel: { fontSize: 12, color: "#475569", whiteSpace: "nowrap" },
  inputRow: { display: "flex", alignItems: "flex-end", gap: 10 },
  textarea: {
    flex: 1, background: "transparent", border: "none", outline: "none",
    color: "#e2e8f0", fontSize: 14, fontFamily: "'DM Sans', sans-serif",
    resize: "none", lineHeight: 1.6, minHeight: 24, maxHeight: 120,
  },
  sendBtn: (canSend) => ({
    width: 40, height: 40, borderRadius: 10, flexShrink: 0, border: "none",
    background: canSend ? "linear-gradient(135deg, #8b5cf6, #06b6d4)" : "rgba(255,255,255,0.05)",
    color: canSend ? "#fff" : "#475569",
    cursor: canSend ? "pointer" : "default",
    display: "flex", alignItems: "center", justifyContent: "center",
    transition: "all 0.2s",
    boxShadow: canSend ? "0 0 20px rgba(139,92,246,0.4)" : "none",
  }),
};

export default function Workspace({ mode, onToggleMode }) {
  const nav = useNavigate();
  const role = getRole();

  const [docs, setDocs] = useState([]);
  const [activeDocId, setActiveDocId] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [lastSources, setLastSources] = useState([]);
  const [convos, setConvos] = useState(() => {
    try { return JSON.parse(localStorage.getItem("convos") || "[]"); }
    catch { return []; }
  });
  const [activeConvoId, setActiveConvoId] = useState(makeConversationId);
  const [messages, setMessages] = useState([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [topK, setTopK] = useState(5);
  const [inputFocused, setInputFocused] = useState(false);
  const [hoveredMsg, setHoveredMsg] = useState(null);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const activeDoc = useMemo(() => {
    if (!Array.isArray(docs)) return null;
    return docs.find((d) => d.id === activeDocId) || null;
  }, [docs, activeDocId]);

  const refreshDocs = useCallback(async () => {
    try {
      const res = await api.get("/docs");
      const data = res.data;
      let arr;
      if (Array.isArray(data)) arr = data;
      else if (data?.docs && Array.isArray(data.docs)) arr = data.docs;
      else if (data?.data && Array.isArray(data.data)) arr = data.data;
      else if (data?.results && Array.isArray(data.results)) arr = data.results;
      else arr = [];
      setDocs(arr);
    } catch (e) {
      console.warn("refreshDocs failed:", e?.response?.status || e.message);
    }
  }, []);

  useEffect(() => {
    refreshDocs();
    const t = setInterval(refreshDocs, 5000);
    return () => clearInterval(t);
  }, [refreshDocs]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "24px";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [q]);

  const saveConvos = (next) => {
    setConvos(next);
    localStorage.setItem("convos", JSON.stringify(next));
  };

  const handleNewChat = () => {
    setMessages([]);
    setQ("");
    setActiveConvoId(makeConversationId());
  };

  const handleLogout = () => {
    clearToken();
    localStorage.removeItem("role");
    nav("/login");
  };

  const send = async (text) => {
    const msg = (text || q).trim();
    if (!msg || busy) return;
    setQ("");
    setBusy(true);
    const next = [...messages, { role: "user", content: msg }];
    setMessages(next);
    try {
      const payload = { question: msg, top_k: topK, conversation_id: activeConvoId, history_k: 6 };
      if (activeDocId) payload.doc_id = activeDocId;
      const res = await api.post("/chat/query", payload);
      const answer = res.data?.answer || "No answer";
      const sources = res.data?.sources || [];
      setMessages((m) => [...m, { role: "bot", content: answer, sources }]);
      const title = msg.slice(0, 36);
      const updated = [
        ...convos.filter((c) => c.id !== activeConvoId),
        { id: activeConvoId, title, updatedAt: Date.now() },
      ];
      saveConvos(updated);
    } catch (e) {
      const errMsg = e?.response?.data?.detail || e.message || "Chat failed";
      setMessages((m) => [...m, { role: "bot", content: `Error: ${errMsg}` }]);
    } finally {
      setBusy(false);
    }
  };

  const suggestions = [
    "Summarize this document",
    "List the key points",
    "What are the main requirements?",
    "Find important dates or deadlines",
  ];

  return (
    <div style={S.root}>
      <div style={S.blob1} />
      <div style={S.blob2} />
      <div style={S.blob3} />

      {/* ── SIDEBAR ── */}
      <aside style={S.sidebar}>
        <div style={S.sidebarTop}>
          <div style={S.brand}>
            <div style={S.brandGem}>✦</div>
            <div>
              <div style={S.brandName}>Aurora</div>
              <div style={S.brandSub}>Knowledge Bot</div>
            </div>
          </div>
          <button
            style={S.newChatBtn}
            onClick={handleNewChat}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(139,92,246,0.22)"; e.currentTarget.style.borderColor = "rgba(139,92,246,0.6)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(139,92,246,0.12)"; e.currentTarget.style.borderColor = "rgba(139,92,246,0.35)"; }}
          >
            <AddIcon style={{ fontSize: 15 }} />
            New conversation
          </button>
        </div>

        {/* Documents section */}
        <div style={S.sectionLabel}>Documents</div>
        <div style={{ ...S.scrollArea, maxHeight: "32vh" }}>
          <div
            style={S.docItem(activeDocId === null)}
            onClick={() => setActiveDocId(null)}
            onMouseEnter={e => { if (activeDocId !== null) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
            onMouseLeave={e => { if (activeDocId !== null) e.currentTarget.style.background = "transparent"; }}
          >
            <FolderOpenIcon style={{ fontSize: 15, color: "#8b5cf6", flexShrink: 0 }} />
            <span style={S.docName}>All Documents</span>
          </div>
          {docs.length === 0
            ? <div style={{ padding: "8px 12px", fontSize: 12, color: "#334155" }}>No documents yet</div>
            : docs.map((d) => (
              <div
                key={d.id}
                style={S.docItem(activeDocId === d.id)}
                onClick={() => setActiveDocId(d.id)}
                onMouseEnter={e => { if (activeDocId !== d.id) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                onMouseLeave={e => { if (activeDocId !== d.id) e.currentTarget.style.background = "transparent"; }}
              >
                <div style={S.docDot(d.status)} />
                <span style={S.docName}>{d.filename}</span>
              </div>
            ))
          }
        </div>

        {/* Chats section */}
        <div style={S.sectionLabel}>Recent chats</div>
        <div style={{ ...S.scrollArea, flex: 1 }}>
          {convos.length === 0
            ? <div style={{ padding: "8px 12px", fontSize: 12, color: "#334155" }}>No chats yet</div>
            : convos.slice().reverse().slice(0, 8).map((c) => (
              <div
                key={c.id}
                style={S.convoItem(c.id === activeConvoId)}
                onClick={() => setActiveConvoId(c.id)}
                onMouseEnter={e => { if (c.id !== activeConvoId) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                onMouseLeave={e => { if (c.id !== activeConvoId) e.currentTarget.style.background = "transparent"; }}
              >
                <div style={S.convoTitle}>{c.title || "Conversation"}</div>
                <div style={S.convoDate}>{new Date(c.updatedAt).toLocaleDateString()}</div>
              </div>
            ))
          }
        </div>

        {/* Bottom actions */}
        <div style={S.sidebarBottom}>
          {[
            { icon: <CloudUploadIcon style={{ fontSize: 16 }} />, label: "Upload document", onClick: () => setUploadOpen(true) },
            { icon: <RefreshIcon style={{ fontSize: 16 }} />, label: "Refresh docs", onClick: refreshDocs },
            ...(role === "ADMIN" ? [{ icon: <AdminPanelSettingsIcon style={{ fontSize: 16 }} />, label: "Admin panel", onClick: () => nav("/admin") }] : []),
          ].map(({ icon, label, onClick }) => (
            <button
              key={label}
              style={S.bottomBtn}
              onClick={onClick}
              onMouseEnter={e => { e.currentTarget.style.color = "#e2e8f0"; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "#64748b"; e.currentTarget.style.background = "transparent"; }}
            >
              {icon}{label}
            </button>
          ))}

          <div style={{ height: 1, background: "rgba(255,255,255,0.05)", margin: "6px 0" }} />

          <button
            style={{ ...S.bottomBtn, color: "#ef4444" }}
            onClick={handleLogout}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.08)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
          >
            <LogoutIcon style={{ fontSize: 16 }} />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main style={S.main}>
        {/* Top bar */}
        <div style={S.topBar}>
          <div>
            <div style={S.topBarTitle}>
              {activeDoc ? activeDoc.filename : "All Documents"}
            </div>
            <div style={S.topBarMeta}>
              {activeDoc ? (
                <>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor(activeDoc.status), display: "inline-block", boxShadow: `0 0 6px ${statusColor(activeDoc.status)}` }} />
                  {activeDoc.status || "UNKNOWN"}
                  {activeDoc.status !== "INDEXED" && <span style={{ color: "#fb923c", marginLeft: 8 }}>— Indexing in progress</span>}
                </>
              ) : (
                <>
                  <AutoAwesomeIcon style={{ fontSize: 13, color: "#8b5cf6" }} />
                  Searching across {docs.length} document{docs.length !== 1 ? "s" : ""}
                </>
              )}
            </div>
          </div>
          <div style={S.topBarRight}>
            <button
              style={S.topBtn}
              onClick={() => setSourcesOpen(true)}
              onMouseEnter={e => { e.currentTarget.style.color = "#e2e8f0"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
            >
              View sources
            </button>
            <div style={{ padding: "5px 10px", borderRadius: 7, background: "rgba(139,92,246,0.12)", border: "1px solid rgba(139,92,246,0.25)", fontSize: 11, color: "#a78bfa", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" }}>
              {role}
            </div>
          </div>
        </div>

        {/* Messages */}
        <div style={S.messagesWrap}>
          {messages.length === 0 ? (
            <div style={S.emptyState}>
              <div style={S.emptyIcon}>✦</div>
              <div>
                <div style={S.emptyTitle}>What would you like to know?</div>
                <div style={{ ...S.emptySubtitle, marginTop: 8 }}>
                  Ask anything about your documents. I'll find the answers.
                </div>
              </div>
              <div style={S.suggestionGrid}>
                {suggestions.map((s) => (
                  <button
                    key={s}
                    style={S.suggestionBtn}
                    onClick={() => send(s)}
                    onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "#e2e8f0"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.03)"; e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                style={S.msgRow(m.role)}
                onMouseEnter={() => setHoveredMsg(idx)}
                onMouseLeave={() => setHoveredMsg(null)}
              >
                <div style={S.msgBubble(m.role)}>
                  <div style={S.msgLabel}>{m.role === "user" ? "You" : "Aurora"}</div>
                  <div style={S.msgText}>{m.content}</div>

                  {m.role === "bot" && (
                    <button
                      onClick={() => navigator.clipboard.writeText(m.content)}
                      title="Copy"
                      style={{
                        position: "absolute", top: 10, right: 10,
                        background: "transparent", border: "none",
                        color: "#475569", cursor: "pointer", padding: 4,
                        borderRadius: 6, opacity: hoveredMsg === idx ? 1 : 0,
                        transition: "opacity 0.2s",
                      }}
                    >
                      <ContentCopyIcon style={{ fontSize: 14 }} />
                    </button>
                  )}

                  {m.role === "bot" && m.sources?.length > 0 && (
                    <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <span
                        onClick={() => { setLastSources(m.sources); setSourcesOpen(true); }}
                        style={{ fontSize: 11, color: "#8b5cf6", cursor: "pointer", padding: "3px 8px", borderRadius: 6, border: "1px solid rgba(139,92,246,0.3)", background: "rgba(139,92,246,0.1)" }}
                      >
                        {m.sources.length} source{m.sources.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {busy && (
            <div style={S.msgRow("bot")}>
              <div style={{ ...S.msgBubble("bot"), display: "flex", gap: 5, alignItems: "center", padding: "16px 20px" }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "#8b5cf6", animation: "auraPulse 1.2s ease-in-out infinite", animationDelay: `${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={S.inputWrap}>
          <div style={{ ...S.inputBox, ...(inputFocused ? { borderColor: "rgba(139,92,246,0.5)", boxShadow: "0 0 0 3px rgba(139,92,246,0.1)" } : {}) }}>
            <div style={S.sliderRow}>
              <span style={S.sliderLabel}>Sources: {topK}</span>
              <div style={{ flex: 1, maxWidth: 140 }}>
                <Slider
                  value={topK} min={3} max={10} step={1}
                  onChange={(_, v) => setTopK(v)}
                  size="small"
                  sx={{ color: "#8b5cf6", padding: "6px 0", "& .MuiSlider-thumb": { width: 12, height: 12 }, "& .MuiSlider-rail": { opacity: 0.2 } }}
                />
              </div>
            </div>
            <div style={S.inputRow}>
              <textarea
                ref={textareaRef}
                style={S.textarea}
                placeholder="Ask anything about your documents…"
                value={q}
                rows={1}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
              />
              <button style={S.sendBtn(!!q.trim() && !busy)} onClick={() => send()} disabled={!q.trim() || busy}>
                <SendIcon style={{ fontSize: 16 }} />
              </button>
            </div>
          </div>
          <div style={{ textAlign: "center", marginTop: 10, fontSize: 11, color: "#1e293b" }}>
            Aurora may make mistakes. Verify important information from source documents.
          </div>
        </div>
      </main>

      <style>{`
        @keyframes auraPulse {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      <UploadDialog open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={() => { setUploadOpen(false); refreshDocs(); }} />
      <SourcesDrawer open={sourcesOpen} onClose={() => setSourcesOpen(false)} sources={lastSources} />
    </div>
  );
}