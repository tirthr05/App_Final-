import React, { useEffect, useState } from "react";
import { Paper, Typography, Divider } from "@mui/material";
import AuroraShell from "../components/AuroraShell";
import { api } from "../api/client";
import { getRole } from "../auth/auth";

export default function Admin({ mode, onToggleMode }) {
  const role = getRole();
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const s = await api.get("/admin/stats");
        setStats(s.data);
        const l = await api.get("/admin/logs?limit=10");
        setLogs(l.data || []);
      } catch {
        // ignore; backend will block non-admin
      }
    };
    load();
  }, []);

  return (
    <AuroraShell title="Admin Panel" mode={mode} onToggleMode={onToggleMode}>
      <Paper className="p-5" elevation={0}>
        <Typography variant="h6" sx={{ fontWeight: 900 }}>
          System Overview
        </Typography>
        <Typography sx={{ opacity: 0.75, mt: 0.5 }}>
          Visible only for ADMIN.
        </Typography>

        <Divider sx={{ my: 2 }} />

        {role !== "ADMIN" ? (
          <Typography sx={{ opacity: 0.8 }}>
            You are not an admin. This page will be blocked by the backend.
          </Typography>
        ) : (
          <>
            <Typography sx={{ fontWeight: 800 }}>Stats</Typography>
            <pre className="mt-2 rounded-2xl border border-white/10 bg-white/5 p-3 overflow-auto">
              {JSON.stringify(stats, null, 2)}
            </pre>

            <Typography sx={{ fontWeight: 800, mt: 3 }}>Latest Logs</Typography>
            <pre className="mt-2 rounded-2xl border border-white/10 bg-white/5 p-3 overflow-auto">
              {JSON.stringify(logs, null, 2)}
            </pre>
          </>
        )}
      </Paper>
    </AuroraShell>
  );
}