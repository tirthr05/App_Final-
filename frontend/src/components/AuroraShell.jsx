import React from "react";
import {
  AppBar, Toolbar, Typography, IconButton,
  Box, Tooltip, Chip,
} from "@mui/material";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import { useNavigate } from "react-router-dom";
import { clearToken, getRole } from "../auth/auth";

/**
 * AuroraShell — main app layout wrapper.
 *
 * FIX: original had `<Box>{/* page content *\/}</Box>` — children
 * were never rendered so Workspace and Admin were completely blank.
 * Fixed by rendering {children} inside the content Box.
 */
export default function AuroraShell({ title, mode, onToggleMode, rightSlot, children }) {
  const nav = useNavigate();
  const role = getRole();

  const logout = () => {
    clearToken();
    localStorage.removeItem("role");
    nav("/login");
  };

  return (
    <Box sx={{ minHeight: "100vh" }}>
      {/* Aurora animated background */}
      <div className="fixed inset-0 -z-10">
        <div className="h-full w-full bg-gradient-to-br from-purple-950 via-slate-950 to-cyan-950" />
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="absolute top-40 right-0 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
      </div>

      <AppBar position="sticky" elevation={0} sx={{ background: "rgba(7,10,18,0.7)", backdropFilter: "blur(12px)" }}>
        <Toolbar className="gap-3">
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {title || "Aurora Knowledge Bot"}
          </Typography>

          <Chip
            size="small"
            label={role}
            sx={{ ml: 1, opacity: 0.9 }}
            variant="outlined"
          />

          <Box sx={{ flexGrow: 1 }} />

          {rightSlot}

          {role === "ADMIN" && (
            <Tooltip title="Admin Panel">
              <IconButton onClick={() => nav("/admin")} color="inherit">
                <AdminPanelSettingsIcon />
              </IconButton>
            </Tooltip>
          )}

          <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
            <IconButton onClick={onToggleMode} color="inherit">
              {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Logout">
            <IconButton onClick={logout} color="inherit">
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      {/* FIX: was rendering a comment instead of {children} */}
      <Box className="mx-auto w-full max-w-7xl px-4 py-6">
        {children}
      </Box>
    </Box>
  );
}
