/**
 * auth.js — Token storage and auth helpers.
 *
 * FIX: The backend /auth/login response does NOT return a `role` field
 * in the response body — only {access_token, token_type}.
 * The role IS encoded inside the JWT payload as `role`.
 * We now decode it directly from the token instead of relying on the
 * response body, so getRole() always returns the correct value.
 */

export function setToken(token) {
  localStorage.setItem("access_token", token);
  // Decode role from JWT payload and cache it
  const role = _decodeRoleFromToken(token);
  localStorage.setItem("role", role);
}

export function getToken() {
  return localStorage.getItem("access_token");
}

export function clearToken() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("role");
}

export function isLoggedIn() {
  return !!getToken();
}

export function getRole() {
  return localStorage.getItem("role") || "EMPLOYEE";
}

// Legacy — kept for backwards compat but setToken now handles this automatically
export function setRole(role) {
  localStorage.setItem("role", role || "EMPLOYEE");
}

/**
 * Decode the `role` claim from a JWT without verifying the signature.
 * Verification happens on the backend on every request — this is just
 * for UI rendering decisions (which menu items to show, etc.)
 */
function _decodeRoleFromToken(token) {
  try {
    const payload = token.split(".")[1];
    // Base64url → Base64 → JSON
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const decoded = JSON.parse(json);
    return decoded.role || "EMPLOYEE";
  } catch {
    return "EMPLOYEE";
  }
}
