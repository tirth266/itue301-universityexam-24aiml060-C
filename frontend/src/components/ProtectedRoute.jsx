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
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const fallback = role === "doctor" ? "/doctor" : role === "patient" ? "/book" : "/";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
