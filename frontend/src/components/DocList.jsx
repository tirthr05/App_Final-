import React from "react";
import { Typography, Chip } from "@mui/material";

const statusColor = (s) => {
  if (s === "INDEXED") return "success";
  if (s === "PROCESSING") return "warning";
  if (s === "FAILED") return "error";
  return "default";
};

export default function DocList({ docs, activeDocId, onSelectDoc, onSelectAll }) {
  return (
    <div className="space-y-2">
      <div
        onClick={onSelectAll}
        className={`cursor-pointer rounded-2xl border px-3 py-3 ${
          activeDocId === null ? "border-white/30 bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"
        }`}
      >
        <Typography sx={{ fontWeight: 800 }}>All My Docs</Typography>
        <Typography sx={{ opacity: 0.7, fontSize: 12 }}>
          Ask across everything you uploaded
        </Typography>
      </div>

      {docs.length === 0 && (
        <Typography sx={{ opacity: 0.7, fontSize: 13 }}>
          No documents yet. Upload one.
        </Typography>
      )}

      {docs.map((d) => (
        <div
          key={d.id}
          onClick={() => onSelectDoc(d.id)}
          className={`cursor-pointer rounded-2xl border px-3 py-3 ${
            activeDocId === d.id ? "border-white/30 bg-white/10" : "border-white/10 bg-white/5 hover:bg-white/10"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <Typography sx={{ fontWeight: 800, fontSize: 14 }}>
              {d.filename}
            </Typography>
            <Chip size="small" label={d.status || "UNKNOWN"} color={statusColor(d.status)} variant="outlined" />
          </div>
          <Typography sx={{ opacity: 0.7, fontSize: 12, mt: 0.5 }}>
            ID: {d.id} • {d.created_at ? new Date(d.created_at).toLocaleString() : ""}
          </Typography>
        </div>
      ))}
    </div>
  );
}