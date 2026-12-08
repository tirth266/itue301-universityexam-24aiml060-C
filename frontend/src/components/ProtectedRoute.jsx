import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { token, role, ready, logout } = useAuth();
  const location = useLocation();

  if (!ready) {
    return null;
  }

  if (!token) {
    const targetRole = allowedRoles?.[0];
    const loginPath =
      targetRole === "doctor" ? "/doctor" : targetRole === "admin" ? "/admin" : "/patient";
    return <Navigate to={loginPath} replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const fallback =
      role === "doctor"
        ? "/doctor/dashboard"
        : role === "admin"
          ? "/admin/dashboard"
          : role === "patient"
            ? "/book"
            : "/patient";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
