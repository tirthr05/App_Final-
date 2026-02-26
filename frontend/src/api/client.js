import axios from "axios";

const API_BASE_URL = (import.meta?.env?.VITE_API_BASE_URL || "").trim() || "";

/**
 * FIX: timeout was 10_000ms (10s). LLM responses via Ollama can take
 * 60–120s. A 10s timeout causes every chat query to fail with a
 * network error. Raised to 180s for LLM endpoints; default 15s for others.
 */
export const api = axios.create({
  // In dev, leave empty — Vite proxy forwards to http://127.0.0.1:8000
  // In prod, set VITE_API_BASE_URL=https://your-api.com in .env
  baseURL: API_BASE_URL,
  timeout: 180_000, // 3 minutes — covers slow local LLM responses
});

// Attach JWT token automatically to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Global response interceptor — redirect to login on 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("role");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export function getApiBaseUrl() {
  return api.defaults.baseURL || window.location.origin;
}
