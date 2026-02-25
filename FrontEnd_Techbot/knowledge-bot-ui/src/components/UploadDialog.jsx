import React, { useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert, Typography } from "@mui/material";
import { api } from "../api/client";

export default function UploadDialog({ open, onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const upload = async () => {
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);

      // backend expects /docs/upload
      await api.post("/docs/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      onUploaded?.();
    } catch (e) {
      setErr(e?.response?.data?.detail || e.message || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 900 }}>Upload document</DialogTitle>
      <DialogContent>
        <Typography sx={{ opacity: 0.8, mb: 2 }}>
          Supported: PDF, DOCX, TXT. Indexing happens in the background.
        </Typography>

        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

        <input
          type="file"
          accept=".pdf,.docx,.txt"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="outlined">Cancel</Button>
        <Button onClick={upload} variant="contained" disabled={!file || busy}>
          {busy ? "Uploading..." : "Upload"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}