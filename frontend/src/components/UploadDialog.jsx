import React, { useState, useRef } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Alert } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import CloseIcon from "@mui/icons-material/Close";
import { api } from "../api/client";

export default function UploadDialog({ open, onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const reset = () => { setFile(null); setErr(""); setBusy(false); };

  const handleClose = () => { reset(); onClose(); };

  const handleFile = (f) => {
    if (!f) return;
    const allowed = [".pdf", ".docx", ".txt"];
    const ext = "." + f.name.split(".").pop().toLowerCase();
    if (!allowed.includes(ext)) { setErr("Only PDF, DOCX, and TXT files are supported."); return; }
    setErr("");
    setFile(f);
  };

  const upload = async () => {
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await api.post("/docs/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      reset();
      onUploaded?.();
    } catch (e) {
      setErr(e?.response?.data?.detail || e.message || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        style: {
          background: "rgba(14,17,28,0.97)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 20,
          backdropFilter: "blur(20px)",
          boxShadow: "0 25px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(139,92,246,0.1)",
          fontFamily: "'DM Sans', sans-serif",
          overflow: "hidden",
        },
      }}
      slotProps={{
        backdrop: { style: { backdropFilter: "blur(4px)", background: "rgba(0,0,0,0.6)" } },
      }}
    >
      {/* Header */}
      <DialogTitle style={{ padding: "24px 28px 0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, rgba(139,92,246,0.3), rgba(6,182,212,0.3))",
            border: "1px solid rgba(139,92,246,0.3)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <CloudUploadIcon style={{ fontSize: 18, color: "#a78bfa" }} />
          </div>
          <div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 18, color: "#f1f5f9", fontWeight: 400 }}>
              Upload Document
            </div>
            <div style={{ fontSize: 12, color: "#475569", marginTop: 1 }}>
              PDF, DOCX, or TXT — indexed automatically
            </div>
          </div>
        </div>
        <button
          onClick={handleClose}
          style={{ background: "transparent", border: "none", color: "#475569", cursor: "pointer", padding: 6, borderRadius: 8, display: "flex", alignItems: "center", transition: "color 0.15s" }}
          onMouseEnter={e => e.currentTarget.style.color = "#e2e8f0"}
          onMouseLeave={e => e.currentTarget.style.color = "#475569"}
        >
          <CloseIcon style={{ fontSize: 18 }} />
        </button>
      </DialogTitle>

      <DialogContent style={{ padding: "20px 28px" }}>
        {err && (
          <div style={{ marginBottom: 16, padding: "10px 14px", borderRadius: 10, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#fca5a5", fontSize: 13 }}>
            {err}
          </div>
        )}

        {/* Drop zone */}
        <div
          onClick={() => !file && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
          style={{
            border: `2px dashed ${dragOver ? "rgba(139,92,246,0.7)" : file ? "rgba(74,222,128,0.4)" : "rgba(255,255,255,0.1)"}`,
            borderRadius: 14,
            padding: "32px 20px",
            textAlign: "center",
            cursor: file ? "default" : "pointer",
            background: dragOver ? "rgba(139,92,246,0.08)" : file ? "rgba(74,222,128,0.05)" : "rgba(255,255,255,0.02)",
            transition: "all 0.2s",
          }}
        >
          {file ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <InsertDriveFileIcon style={{ fontSize: 20, color: "#4ade80" }} />
              </div>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 500 }}>{file.name}</div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>{formatSize(file.size)}</div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setFile(null); }}
                style={{ marginLeft: "auto", background: "transparent", border: "none", color: "#475569", cursor: "pointer", padding: 4, borderRadius: 6 }}
                onMouseEnter={e => e.currentTarget.style.color = "#ef4444"}
                onMouseLeave={e => e.currentTarget.style.color = "#475569"}
              >
                <CloseIcon style={{ fontSize: 16 }} />
              </button>
            </div>
          ) : (
            <>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.2)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                <CloudUploadIcon style={{ fontSize: 22, color: "#8b5cf6" }} />
              </div>
              <div style={{ fontSize: 14, color: "#e2e8f0", fontWeight: 500 }}>
                {dragOver ? "Drop it here!" : "Drag & drop your file here"}
              </div>
              <div style={{ fontSize: 12, color: "#475569", marginTop: 6 }}>
                or <span style={{ color: "#8b5cf6", cursor: "pointer" }}>browse to choose</span>
              </div>
              <div style={{ marginTop: 14, display: "flex", justifyContent: "center", gap: 8 }}>
                {["PDF", "DOCX", "TXT"].map(t => (
                  <span key={t} style={{ fontSize: 11, color: "#64748b", padding: "3px 8px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.03)" }}>
                    {t}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          style={{ display: "none" }}
          onChange={(e) => handleFile(e.target.files?.[0] || null)}
        />

        <div style={{ marginTop: 14, padding: "10px 14px", borderRadius: 10, background: "rgba(139,92,246,0.06)", border: "1px solid rgba(139,92,246,0.15)", fontSize: 12, color: "#64748b" }}>
          ✦ Indexing happens automatically in the background. You can start chatting once status shows <span style={{ color: "#4ade80" }}>INDEXED</span>.
        </div>
      </DialogContent>

      <DialogActions style={{ padding: "0 28px 24px", gap: 10 }}>
        <button
          onClick={handleClose}
          style={{ padding: "10px 20px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.1)", background: "transparent", color: "#94a3b8", fontSize: 13, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all 0.15s" }}
          onMouseEnter={e => { e.currentTarget.style.color = "#e2e8f0"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.2)"; }}
          onMouseLeave={e => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; }}
        >
          Cancel
        </button>
        <button
          onClick={upload}
          disabled={!file || busy}
          style={{
            padding: "10px 24px", borderRadius: 10, border: "none",
            background: file && !busy ? "linear-gradient(135deg, #8b5cf6, #06b6d4)" : "rgba(255,255,255,0.06)",
            color: file && !busy ? "#fff" : "#475569",
            fontSize: 13, fontWeight: 600, cursor: file && !busy ? "pointer" : "default",
            fontFamily: "'DM Sans', sans-serif", transition: "all 0.2s",
            boxShadow: file && !busy ? "0 0 20px rgba(139,92,246,0.35)" : "none",
            display: "flex", alignItems: "center", gap: 8,
          }}
        >
          {busy ? (
            <>
              <div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "uploadSpin 0.7s linear infinite" }} />
              Uploading…
            </>
          ) : (
            <><CloudUploadIcon style={{ fontSize: 16 }} />Upload</>
          )}
        </button>
      </DialogActions>

      <style>{`
        @keyframes uploadSpin { to { transform: rotate(360deg); } }
      `}</style>
    </Dialog>
  );
}