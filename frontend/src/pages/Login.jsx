import React, { useState, useEffect } from "react";
import { TextField, Button, Alert, IconButton, Tab, Tabs, InputAdornment } from "@mui/material";
import { Visibility, VisibilityOff } from "@mui/icons-material";
import { api } from "../api/client";
import { setToken } from "../auth/auth";
import { useNavigate } from "react-router-dom";

export default function Login({ mode, onToggleMode }) {
  const nav = useNavigate();
  const [tab, setTab] = useState(0); // 0 = sign in, 1 = sign up
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTimeout(() => setMounted(true), 50);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErr(""); setSuccess("");
    if (!email.trim() || !password) return setErr("Please enter your email and password.");
    setBusy(true);
    try {
      const res = await api.post("/auth/login", { email: email.trim(), password });
      const token = res.data?.access_token;
      if (!token) throw new Error("No token returned.");
      setToken(token);
      nav("/app");
    } catch (e2) {
      setErr(e2?.response?.data?.detail || e2?.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErr(""); setSuccess("");
    if (!email.trim() || !password) return setErr("Please fill in all fields.");
    if (password.length < 8) return setErr("Password must be at least 8 characters.");
    if (password !== confirmPassword) return setErr("Passwords do not match.");
    setBusy(true);
    try {
      await api.post("/auth/register", { email: email.trim(), password, role: "EMPLOYEE" });
      setSuccess("Account created! You can now sign in.");
      setTab(0);
      setPassword(""); setConfirmPassword("");
    } catch (e2) {
      setErr(e2?.response?.data?.detail || e2?.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .login-root {
          min-height: 100vh;
          display: flex;
          font-family: 'DM Sans', sans-serif;
          background: #04060f;
          overflow: hidden;
          position: relative;
        }

        /* Animated aurora orbs */
        .orb {
          position: fixed;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.55;
          animation: float 8s ease-in-out infinite;
          pointer-events: none;
        }
        .orb-1 { width: 600px; height: 600px; background: radial-gradient(circle, #5b21b6, transparent 70%); top: -200px; left: -150px; animation-delay: 0s; }
        .orb-2 { width: 500px; height: 500px; background: radial-gradient(circle, #0e7490, transparent 70%); top: 30%; right: -150px; animation-delay: -3s; }
        .orb-3 { width: 400px; height: 400px; background: radial-gradient(circle, #be185d, transparent 70%); bottom: -100px; left: 30%; animation-delay: -5s; }

        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); }
          33% { transform: translateY(-30px) scale(1.03); }
          66% { transform: translateY(15px) scale(0.97); }
        }

        /* Grid lines */
        .grid-bg {
          position: fixed; inset: 0; pointer-events: none;
          background-image:
            linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
          background-size: 60px 60px;
        }

        /* Left panel */
        .left-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 80px;
          position: relative;
          z-index: 1;
        }
        @media (max-width: 900px) { .left-panel { display: none; } }

        .brand-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 100px;
          padding: 6px 16px;
          width: fit-content;
          margin-bottom: 40px;
        }
        .brand-dot { width: 8px; height: 8px; background: #22d3ee; border-radius: 50%; animation: pulse 2s infinite; }
        @keyframes pulse { 0%,100% { opacity:1; box-shadow: 0 0 0 0 rgba(34,211,238,0.4); } 50% { opacity:.7; box-shadow: 0 0 0 8px rgba(34,211,238,0); } }
        .brand-text { font-family: 'DM Sans', sans-serif; font-size: 13px; font-weight: 500; color: rgba(255,255,255,0.7); letter-spacing: 0.05em; }

        .hero-title {
          font-family: 'Syne', sans-serif;
          font-size: clamp(42px, 5vw, 68px);
          font-weight: 800;
          line-height: 1.0;
          color: #fff;
          margin-bottom: 24px;
          letter-spacing: -0.02em;
        }
        .hero-title span { 
          background: linear-gradient(135deg, #7c3aed, #22d3ee, #f472b6);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .hero-desc {
          font-size: 17px;
          color: rgba(255,255,255,0.55);
          line-height: 1.7;
          max-width: 440px;
          margin-bottom: 48px;
          font-weight: 300;
        }

        .features-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          max-width: 440px;
        }
        .feature-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          padding: 16px 20px;
          transition: all 0.3s ease;
        }
        .feature-card:hover { background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.15); transform: translateY(-2px); }
        .feature-icon { font-size: 20px; margin-bottom: 8px; }
        .feature-label { font-size: 13px; font-weight: 500; color: rgba(255,255,255,0.8); }

        /* Right panel */
        .right-panel {
          width: 480px;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 48px;
          position: relative;
          z-index: 1;
          background: rgba(255,255,255,0.02);
          border-left: 1px solid rgba(255,255,255,0.06);
          backdrop-filter: blur(20px);
        }
        @media (max-width: 900px) { .right-panel { width: 100%; border-left: none; } }

        .form-container {
          width: 100%;
          opacity: 0;
          transform: translateY(24px);
          transition: all 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .form-container.mounted { opacity: 1; transform: translateY(0); }

        .form-logo {
          font-family: 'Syne', sans-serif;
          font-size: 22px;
          font-weight: 800;
          color: #fff;
          margin-bottom: 32px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .form-logo-icon {
          width: 36px; height: 36px;
          background: linear-gradient(135deg, #7c3aed, #22d3ee);
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          font-size: 16px;
        }

        .form-heading { font-family: 'Syne', sans-serif; font-size: 28px; font-weight: 700; color: #fff; margin-bottom: 6px; }
        .form-subheading { font-size: 14px; color: rgba(255,255,255,0.45); margin-bottom: 28px; font-weight: 300; }

        /* Tabs */
        .tab-switcher {
          display: flex;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          padding: 4px;
          margin-bottom: 28px;
        }
        .tab-btn {
          flex: 1; padding: 9px; border: none; background: transparent;
          color: rgba(255,255,255,0.45); font-size: 14px; font-weight: 500;
          border-radius: 9px; cursor: pointer; transition: all 0.2s;
          font-family: 'DM Sans', sans-serif;
        }
        .tab-btn.active { background: rgba(255,255,255,0.1); color: #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }

        /* Input fields */
        .field-group { display: flex; flex-direction: column; gap: 14px; margin-bottom: 20px; }

        .input-wrap { position: relative; }
        .custom-input {
          width: 100%; padding: 14px 16px; border-radius: 12px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          color: #fff; font-size: 15px;
          font-family: 'DM Sans', sans-serif;
          outline: none; transition: all 0.2s;
          -webkit-autofill: none;
        }
        .custom-input::placeholder { color: rgba(255,255,255,0.3); }
        .custom-input:focus { border-color: rgba(124,58,237,0.7); background: rgba(124,58,237,0.08); box-shadow: 0 0 0 3px rgba(124,58,237,0.15); }
        .input-label { font-size: 12px; font-weight: 500; color: rgba(255,255,255,0.4); margin-bottom: 6px; letter-spacing: 0.05em; text-transform: uppercase; }

        .show-pw-btn {
          position: absolute; right: 14px; top: 50%;
          transform: translateY(-50%);
          background: none; border: none; cursor: pointer;
          color: rgba(255,255,255,0.35); padding: 4px;
          display: flex; align-items: center;
        }
        .show-pw-btn:hover { color: rgba(255,255,255,0.7); }

        /* Submit button */
        .submit-btn {
          width: 100%; padding: 14px;
          background: linear-gradient(135deg, #7c3aed, #5b21b6);
          border: none; border-radius: 12px;
          color: #fff; font-size: 15px; font-weight: 600;
          font-family: 'DM Sans', sans-serif;
          cursor: pointer; transition: all 0.2s;
          position: relative; overflow: hidden;
          margin-bottom: 16px;
        }
        .submit-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 8px 24px rgba(124,58,237,0.4); background: linear-gradient(135deg, #6d28d9, #4c1d95); }
        .submit-btn:active:not(:disabled) { transform: translateY(0); }
        .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .submit-btn .btn-shine {
          position: absolute; top: 0; left: -100%; width: 60%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent);
          transition: left 0.4s;
        }
        .submit-btn:hover .btn-shine { left: 150%; }

        /* Alert */
        .alert-err { background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.3); border-radius: 10px; padding: 12px 16px; color: #fca5a5; font-size: 14px; margin-bottom: 16px; }
        .alert-ok  { background: rgba(34,197,94,0.12); border: 1px solid rgba(34,197,94,0.3); border-radius: 10px; padding: 12px 16px; color: #86efac; font-size: 14px; margin-bottom: 16px; }

        .divider { display: flex; align-items: center; gap: 12px; margin: 20px 0; }
        .divider-line { flex: 1; height: 1px; background: rgba(255,255,255,0.08); }
        .divider-text { font-size: 12px; color: rgba(255,255,255,0.3); }

        .footer-note { text-align: center; font-size: 12px; color: rgba(255,255,255,0.25); line-height: 1.6; }

        /* Spinner */
        .spinner { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite; display: inline-block; vertical-align: middle; margin-right: 8px; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      <div className="login-root">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="grid-bg" />

        {/* Left marketing panel */}
        <div className="left-panel">
          <div className="brand-badge">
            <div className="brand-dot" />
            <span className="brand-text">AURORA KNOWLEDGE BOT</span>
          </div>

          <h1 className="hero-title">
            Your documents,<br />
            <span>finally searchable.</span>
          </h1>

          <p className="hero-desc">
            Upload PDFs, Word docs, or text files. Ask questions in plain English.
            Get instant answers with source citations — powered by your local AI.
          </p>

          <div className="features-grid">
            {[
              { icon: "⚡", label: "Instant indexing" },
              { icon: "🔍", label: "Source citations" },
              { icon: "💬", label: "Chat history" },
              { icon: "🔒", label: "100% local AI" },
            ].map((f) => (
              <div className="feature-card" key={f.label}>
                <div className="feature-icon">{f.icon}</div>
                <div className="feature-label">{f.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right form panel */}
        <div className="right-panel">
          <div className={`form-container ${mounted ? "mounted" : ""}`}>
            <div className="form-logo">
              <div className="form-logo-icon">✦</div>
              Aurora
            </div>

            <h2 className="form-heading">
              {tab === 0 ? "Welcome back" : "Create account"}
            </h2>
            <p className="form-subheading">
              {tab === 0 ? "Sign in to your workspace" : "Get started for free"}
            </p>

            {/* Tab switcher */}
            <div className="tab-switcher">
              <button className={`tab-btn ${tab === 0 ? "active" : ""}`} onClick={() => { setTab(0); setErr(""); setSuccess(""); }}>
                Sign In
              </button>
              <button className={`tab-btn ${tab === 1 ? "active" : ""}`} onClick={() => { setTab(1); setErr(""); setSuccess(""); }}>
                Sign Up
              </button>
            </div>

            {err && <div className="alert-err">⚠ {err}</div>}
            {success && <div className="alert-ok">✓ {success}</div>}

            <form onSubmit={tab === 0 ? handleLogin : handleRegister}>
              <div className="field-group">
                <div>
                  <div className="input-label">Email address</div>
                  <div className="input-wrap">
                    <input
                      className="custom-input"
                      type="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div>
                  <div className="input-label">Password</div>
                  <div className="input-wrap">
                    <input
                      className="custom-input"
                      type={showPassword ? "text" : "password"}
                      placeholder={tab === 1 ? "Min. 8 characters" : "Your password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={tab === 0 ? "current-password" : "new-password"}
                      style={{ paddingRight: "44px" }}
                    />
                    <button type="button" className="show-pw-btn" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? "🙈" : "👁"}
                    </button>
                  </div>
                </div>

                {tab === 1 && (
                  <div>
                    <div className="input-label">Confirm Password</div>
                    <div className="input-wrap">
                      <input
                        className="custom-input"
                        type={showPassword ? "text" : "password"}
                        placeholder="Repeat your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button type="submit" className="submit-btn" disabled={busy}>
                <span className="btn-shine" />
                {busy ? (
                  <><span className="spinner" />{tab === 0 ? "Signing in…" : "Creating account…"}</>
                ) : (
                  tab === 0 ? "Sign in →" : "Create account →"
                )}
              </button>
            </form>

            <div className="divider">
              <div className="divider-line" />
              <span className="divider-text">
                {tab === 0 ? "No account yet?" : "Already have one?"}
              </span>
              <div className="divider-line" />
            </div>

            <button
              className="tab-btn"
              style={{ width: "100%", border: "1px solid rgba(255,255,255,0.1)", padding: "11px" }}
              onClick={() => { setTab(tab === 0 ? 1 : 0); setErr(""); setSuccess(""); }}
            >
              {tab === 0 ? "Create a new account" : "Back to sign in"}
            </button>

            <p className="footer-note" style={{ marginTop: "24px" }}>
              All data stays on your machine.<br />Powered by Ollama + FAISS.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}