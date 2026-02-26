import React, { useEffect, useState } from "react";
import {
  Paper, Typography, Divider, Tabs, Tab,
  Box, Chip, Alert, CircularProgress,
} from "@mui/material";
import AuroraShell from "../components/AuroraShell";
import { api } from "../api/client";

function StatCard({ label, value, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col gap-1">
      <Typography sx={{ opacity: 0.7, fontSize: 13 }}>{label}</Typography>
      <Typography sx={{ fontWeight: 900, fontSize: 28, color }}>{value ?? "—"}</Typography>
    </div>
  );
}

export default function Admin({ mode, onToggleMode }) {
  const [tab, setTab] = useState(0);
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [docs, setDocs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setErr("");
      try {
        const [sRes, lRes, dRes, uRes] = await Promise.all([
          api.get("/admin/stats"),
          api.get("/admin/logs?limit=20"),
          api.get("/admin/docs"),
          api.get("/admin/users"),
        ]);
        setStats(sRes.data);
        setLogs(lRes.data || []);
        setDocs(dRes.data || []);
        setUsers(uRes.data || []);
      } catch (e) {
        setErr(e?.response?.data?.detail || e.message || "Failed to load admin data");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statusColor = (s) => {
    if (s === "INDEXED") return "success";
    if (s === "PROCESSING") return "warning";
    if (s === "FAILED") return "error";
    return "default";
  };

  return (
    <AuroraShell title="Admin Panel" mode={mode} onToggleMode={onToggleMode}>
      {loading && (
        <Box className="flex justify-center py-16">
          <CircularProgress />
        </Box>
      )}

      {err && <Alert severity="error" sx={{ mb: 3 }}>{err}</Alert>}

      {!loading && !err && (
        <Paper elevation={0} className="p-5">
          <Typography variant="h6" sx={{ fontWeight: 900 }}>
            System Overview
          </Typography>

          {/* Stats cards */}
          {stats && (
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard label="Total Documents" value={stats.documents?.total} />
              <StatCard label="Indexed" value={stats.documents?.indexed} color="#22c55e" />
              <StatCard label="Failed" value={stats.documents?.failed} color="#ef4444" />
              <StatCard label="Total Queries" value={stats.queries?.total} color="#22d3ee" />
            </div>
          )}

          <Divider sx={{ my: 3 }} />

          <Tabs value={tab} onChange={(_, v) => setTab(v)}>
            <Tab label={`Documents (${docs.length})`} />
            <Tab label={`Chat Logs (${logs.length})`} />
            <Tab label={`Users (${users.length})`} />
          </Tabs>

          {/* Documents tab */}
          {tab === 0 && (
            <div className="mt-4 space-y-2">
              {docs.length === 0 && (
                <Typography sx={{ opacity: 0.7 }}>No documents uploaded yet.</Typography>
              )}
              {docs.map((d) => (
                <div key={d.id} className="rounded-2xl border border-white/10 bg-white/5 p-3 flex items-center justify-between gap-3">
                  <div>
                    <Typography sx={{ fontWeight: 800, fontSize: 14 }}>{d.filename}</Typography>
                    <Typography sx={{ opacity: 0.65, fontSize: 12 }}>
                      ID: {d.id} · {d.created_at ? new Date(d.created_at).toLocaleString() : ""}
                    </Typography>
                  </div>
                  <Chip size="small" label={d.status} color={statusColor(d.status)} variant="outlined" />
                </div>
              ))}
            </div>
          )}

          {/* Chat logs tab */}
          {tab === 1 && (
            <div className="mt-4 space-y-3">
              {logs.length === 0 && (
                <Typography sx={{ opacity: 0.7 }}>No chat logs yet.</Typography>
              )}
              {logs.map((l) => (
                <div key={l.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Typography sx={{ fontWeight: 800, fontSize: 13 }}>
                      User #{l.user_id}
                    </Typography>
                    <Typography sx={{ opacity: 0.6, fontSize: 12 }}>
                      {l.created_at ? new Date(l.created_at).toLocaleString() : ""}
                    </Typography>
                  </div>
                  <Typography sx={{ mt: 0.5, fontWeight: 700, fontSize: 13, opacity: 0.9 }}>
                    Q: {l.question}
                  </Typography>
                  <Typography sx={{ mt: 0.5, fontSize: 13, opacity: 0.75 }}>
                    A: {l.answer?.slice(0, 200)}{l.answer?.length > 200 ? "…" : ""}
                  </Typography>
                </div>
              ))}
            </div>
          )}

          {/* Users tab */}
          {tab === 2 && (
            <div className="mt-4 space-y-2">
              {users.length === 0 && (
                <Typography sx={{ opacity: 0.7 }}>No users found.</Typography>
              )}
              {users.map((u) => (
                <div key={u.id} className="rounded-2xl border border-white/10 bg-white/5 p-3 flex items-center justify-between gap-3">
                  <div>
                    <Typography sx={{ fontWeight: 800, fontSize: 14 }}>{u.email}</Typography>
                    <Typography sx={{ opacity: 0.65, fontSize: 12 }}>
                      ID: {u.id} · Joined {u.created_at ? new Date(u.created_at).toLocaleString() : ""}
                    </Typography>
                  </div>
                  <Chip
                    size="small"
                    label={u.role}
                    color={u.role === "ADMIN" ? "primary" : "default"}
                    variant="outlined"
                  />
                </div>
              ))}
            </div>
          )}
        </Paper>
      )}
    </AuroraShell>
  );
}
