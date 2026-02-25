import React, { useEffect, useMemo, useState } from "react";
import { Paper, Box, Typography, Button, Chip, Divider, IconButton, Tooltip } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import { api } from "../api/client";
import AuroraShell from "../components/AuroraShell";
import UploadDialog from "../components/UploadDialog";
import DocList from "../components/DocList";
import ChatPanel from "../components/ChatPanel";
import SourcesDrawer from "../components/SourcesDrawer";

function makeConversationId() {
  return `c_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

export default function Workspace({ mode, onToggleMode }) {
  const [docs, setDocs] = useState([]);
  const [activeDocId, setActiveDocId] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [lastSources, setLastSources] = useState([]);

  // chat history (frontend)
  const [convos, setConvos] = useState(() => {
    try { return JSON.parse(localStorage.getItem("convos") || "[]"); }
    catch { return []; }
  });
  const [activeConvoId, setActiveConvoId] = useState(makeConversationId());

  const activeDoc = useMemo(() => docs.find(d => d.id === activeDocId) || null, [docs, activeDocId]);

  const refreshDocs = async () => {
    const res = await api.get("/docs");
    setDocs(res.data || []);
  };

  useEffect(() => {
    refreshDocs();
    const t = setInterval(refreshDocs, 5000); // poll status
    return () => clearInterval(t);
  }, []);

  const onNewChat = () => {
    setActiveConvoId(makeConversationId());
  };

  const saveConvos = (next) => {
    setConvos(next);
    localStorage.setItem("convos", JSON.stringify(next));
  };

  return (
    <AuroraShell title="Aurora Knowledge Bot" mode={mode} onToggleMode={onToggleMode}
      rightSlot={
        <Tooltip title="Refresh documents">
          <IconButton onClick={refreshDocs} color="inherit">
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      }
    >
      <div className="grid grid-cols-12 gap-4">
        {/* Sidebar */}
        <Paper className="col-span-12 lg:col-span-3 p-4" elevation={0}>
          <div className="flex items-center justify-between">
            <Typography sx={{ fontWeight: 900 }}>My Library</Typography>
            <Button size="small" variant="contained" startIcon={<AddIcon />} onClick={() => setUploadOpen(true)}>
              Upload
            </Button>
          </div>

          <Typography sx={{ mt: 1, opacity: 0.75, fontSize: 13 }}>
            Pick a document to scope your chat, or select “All docs”.
          </Typography>

          <Divider sx={{ my: 2 }} />

          <DocList
            docs={docs}
            activeDocId={activeDocId}
            onSelectDoc={(id) => setActiveDocId(id)}
            onSelectAll={() => setActiveDocId(null)}
          />

          <Divider sx={{ my: 2 }} />

          <div className="flex items-center justify-between">
            <Typography sx={{ fontWeight: 900 }}>Chats</Typography>
            <Button size="small" variant="outlined" onClick={onNewChat}>New</Button>
          </div>

          <div className="mt-2 space-y-2">
            {convos.length === 0 && (
              <Typography sx={{ opacity: 0.7, fontSize: 13 }}>No saved chats yet.</Typography>
            )}
            {convos.slice().reverse().slice(0, 6).map((c) => (
              <div
                key={c.id}
                onClick={() => setActiveConvoId(c.id)}
                className={`cursor-pointer rounded-2xl border px-3 py-2 ${
                  c.id === activeConvoId ? "border-white/30 bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <Typography sx={{ fontWeight: 700, fontSize: 14 }}>
                  {c.title || "Conversation"}
                </Typography>
                <Typography sx={{ opacity: 0.7, fontSize: 12 }}>
                  {new Date(c.updatedAt).toLocaleString()}
                </Typography>
              </div>
            ))}
          </div>
        </Paper>

        {/* Main */}
        <Paper className="col-span-12 lg:col-span-9 p-4" elevation={0}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>
                {activeDoc ? activeDoc.filename : "All My Docs"}
              </Typography>
              <div className="mt-1 flex items-center gap-2">
                <Chip
                  size="small"
                  label={activeDoc ? (activeDoc.status || "UNKNOWN") : "SCOPE: ALL"}
                  variant="outlined"
                />
                {activeDoc && (
                  <Typography sx={{ opacity: 0.75, fontSize: 13 }}>
                    Tip: wait until INDEXED for best answers.
                  </Typography>
                )}
              </div>
            </div>

            <Button variant="outlined" onClick={() => { setSourcesOpen(true); }}>
              View Sources
            </Button>
          </div>

          <Divider sx={{ my: 2 }} />

          <ChatPanel
            activeDocId={activeDocId}
            conversationId={activeConvoId}
            onSources={(src) => { setLastSources(src); setSourcesOpen(true); }}
            onConvoMeta={(meta) => {
              // Save title/update time in localStorage
              const next = [...convos.filter(c => c.id !== meta.id), meta];
              saveConvos(next);
            }}
          />
        </Paper>
      </div>

      <UploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => { setUploadOpen(false); refreshDocs(); }}
      />

      <SourcesDrawer
        open={sourcesOpen}
        onClose={() => setSourcesOpen(false)}
        sources={lastSources}
      />
    </AuroraShell>
  );
}