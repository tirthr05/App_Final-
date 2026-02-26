import React from "react";
import { Navigate } from "react-router-dom";
import { isLoggedIn, getRole } from "../auth/auth";

/**
 * ProtectedRoute — guards pages behind authentication.
 * Pass adminOnly={true} to also require ADMIN role.
 *
 * FIX: added adminOnly support so /admin redirects non-admins
 * instead of showing a broken page.
 */
export default function ProtectedRoute({ children, adminOnly = false }) {
  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && getRole() !== "ADMIN") {
    return <Navigate to="/app" replace />;
  }

  return children;
}
