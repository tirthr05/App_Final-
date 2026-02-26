import React, { useMemo, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider, CssBaseline } from "@mui/material";
import { makeAuroraTheme } from "./theme/theme";

// FIX: was "./Pages/Login.jsx" (capital P) — crashes on Linux/case-sensitive filesystems
import Login from "./pages/Login";
import Workspace from "./pages/Workspace";
import Admin from "./pages/Admin";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  const [mode, setMode] = useState(localStorage.getItem("ui_mode") || "dark");
  const theme = useMemo(() => makeAuroraTheme(mode), [mode]);

  const toggleMode = () => {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    localStorage.setItem("ui_mode", next);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/" element={<Navigate to="/app" replace />} />
        <Route path="/login" element={<Login mode={mode} onToggleMode={toggleMode} />} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <Workspace mode={mode} onToggleMode={toggleMode} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute adminOnly>
              <Admin mode={mode} onToggleMode={toggleMode} />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </ThemeProvider>
  );
}
