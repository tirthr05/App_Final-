export function setToken(token) {
  localStorage.setItem("access_token", token);
}
export function getToken() {
  return localStorage.getItem("access_token");
}
export function clearToken() {
  localStorage.removeItem("access_token");
}
export function isLoggedIn() {
  return !!getToken();
}

/**
 * Optional: if your backend returns role somewhere, store it.
 * If not available, this safely defaults to "USER".
 */
export function setRole(role) {
  localStorage.setItem("role", role || "USER");
}
export function getRole() {
  return localStorage.getItem("role") || "USER";
}