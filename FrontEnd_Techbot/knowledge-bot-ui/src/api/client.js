import axios from "axios";

const API_BASE_URL =
  (import.meta?.env?.VITE_API_BASE_URL || "").trim() || "";

export const api = axios.create({
  // In dev, leave empty and use Vite proxy (see vite.config.js).
  // In prod, set VITE_API_BASE_URL (e.g. https://api.example.com).
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Attach token automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiBaseUrl() {
  return api.defaults.baseURL || window.location.origin;
}