import React, { useState } from "react";
import {
  Paper,
  TextField,
  Typography,
  Button,
  Alert,
  IconButton,
  Divider,
  Box,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { api, getApiBaseUrl } from "../api/client";
import { setToken, setRole } from "../auth/auth";
import { useNavigate } from "react-router-dom";

export default function Login({ mode = "dark", onToggleMode }) {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);

    try {
      const cleanEmail = email.trim();
      const cleanPass = password;

      if (!cleanEmail || !cleanPass) {
        throw new Error("Please enter email and password.");
      }

      // ✅ Your backend supports: POST /auth/login (JSON)
      const res = await api.post("/auth/login", {
        email: cleanEmail,
        password: cleanPass,
      });

      // Expect backend to return { access_token, role? }
      const token = res.data?.access_token;
      if (!token) throw new Error("No token returned from server.");

      setToken(token);
      setRole(res.data?.role || "USER");

      nav("/app");
    } catch (e2) {
      const detail =
        e2?.response?.data?.detail ||
        e2?.response?.data?.message ||
        (typeof e2?.response?.data === "string" ? e2.response.data : "") ||
        e2?.message ||
        "Login failed";
      setErr(detail);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Aurora background */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950 via-[#070A12] to-slate-950" />
      <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl -z-10" />
      <div className="absolute top-48 -right-24 h-96 w-96 rounded-full bg-cyan-400/15 blur-3xl -z-10" />
      <div className="absolute bottom-[-120px] left-1/3 h-96 w-96 rounded-full bg-fuchsia-500/10 blur-3xl -z-10" />

      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          {/* Left marketing panel */}
          <div className="hidden lg:block">
            <div className="flex items-center gap-2 opacity-90">
              <AutoAwesomeIcon />
              <Typography sx={{ fontWeight: 900, letterSpacing: 0.2 }}>
                Aurora Enterprise
              </Typography>
            </div>

            <Typography
              variant="h2"
              sx={{ fontWeight: 950, mt: 3, lineHeight: 1.05 }}
            >
              Chat with your documents.
              <br />
              Get answers with sources.
            </Typography>

            <Typography sx={{ mt: 2, opacity: 0.75, fontSize: 16, maxWidth: 520 }}>
              Upload PDFs/DOCX, index instantly, then ask questions across one
              document or your entire library.
            </Typography>

            <div className="mt-6 grid grid-cols-2 gap-3 max-w-xl">
              {[
                "Instant indexing status",
                "Source links to uploads",
                "Conversation history",
                "Doc-scoped chat",
              ].map((t) => (
                <div
                  key={t}
                  className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
                >
                  <Typography sx={{ fontWeight: 800, fontSize: 14 }}>{t}</Typography>
                </div>
              ))}
            </div>
          </div>

          {/* Right login card */}
          <Paper
            elevation={0}
            className="p-6 lg:p-8 rounded-2xl"
            sx={{
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.04)",
              backdropFilter: "blur(10px)",
            }}
          >
            <Box className="flex items-center justify-between">
              <div>
                <Typography variant="h5" sx={{ fontWeight: 950 }}>
                  Sign in
                </Typography>
                <Typography sx={{ opacity: 0.7, mt: 0.5 }}>
                  Continue to your workspace
                </Typography>
              </div>

              <IconButton onClick={onToggleMode} size="small" aria-label="toggle theme">
                {mode === "dark" ? "☀️" : "🌙"}
              </IconButton>
            </Box>

            <Divider sx={{ my: 2 }} />

            {err ? (
              <Alert severity="error" sx={{ mb: 2 }}>
                {err}
              </Alert>
            ) : null}

            <form onSubmit={submit} className="space-y-4">
              <TextField
                fullWidth
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
              <TextField
                fullWidth
                label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                autoComplete="current-password"
              />

              <Button
                type="submit"
                fullWidth
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                disabled={busy}
                sx={{ py: 1.2 }}
              >
                {busy ? "Signing in..." : "Continue"}
              </Button>
            </form>

            <Typography sx={{ mt: 2, opacity: 0.6, fontSize: 12 }}>
              API base URL: <code>{getApiBaseUrl()}</code>
            </Typography>
          </Paper>
        </div>
      </div>
    </div>
  );
}