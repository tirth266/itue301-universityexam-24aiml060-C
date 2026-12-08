import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { apiFetch } from "../utils/api";
import "../styles/auth.css";

const EyeIcon = ({ size = 16, fill = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = ({ size = 16, fill = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 5.64 13 1 1 0 0 0 5 13l1.43 1.43a9.91 9.91 0 0 1 4.13 0l1.43-1.43A1 1 0 0 0 12 13c3 0 5.24-2 6.11-4.75" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const DASHBOARD_BY_ROLE = {
  patient: "/book",
  doctor: "/doctor/dashboard",
  admin: "/admin/dashboard",
};

const PORTAL_META = {
  patient: {
    badge: "Patient Portal",
    title: "Patient Sign In",
    subtitle: "Book appointments, view upcoming visits, and manage your consultations.",
  },
  doctor: {
    badge: "Doctor Portal",
    title: "Doctor Sign In",
    subtitle: "Manage your assigned appointments, update visit statuses, and control availability.",
  },
  admin: {
    badge: "Admin Portal",
    title: "Admin Sign In",
    subtitle: "Monitor clinic-wide statistics, appointments, doctors, and user accounts.",
  },
};

export default function LoginPage({ portalRole = "patient" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const meta = PORTAL_META[portalRole] || PORTAL_META.patient;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await apiFetch("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
        skipAuth: true,
      });

      const resolvedRole = data.user?.role || data.role || null;
      if (resolvedRole !== portalRole) {
        setError("This account does not have access to this portal.");
        setLoading(false);
        return;
      }

      login(data.token, data.user, resolvedRole);

      const fromPath = location.state?.from?.pathname;
      const allowedByRole = {
        doctor: ["/doctor/dashboard"],
        patient: ["/book", "/my-appointments"],
        admin: ["/admin/dashboard"],
      };
      const defaultPath = DASHBOARD_BY_ROLE[resolvedRole] || "/book";
      const targetPath =
        fromPath && allowedByRole[resolvedRole]?.includes(fromPath)
          ? fromPath
          : defaultPath;

      navigate(targetPath, { replace: true });
    } catch (err) {
      if (err.status === 401) {
        setError("Invalid email or password. Please check your credentials and try again.");
      } else {
        setError(err.message || "Login failed");
      }
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-illustration">
        <div className="illustration-card">
          <div className="cross-large">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4" />
              <path d="M9 12H5" />
              <path d="M12 22v-4" />
              <path d="M12 9V5" />
            </svg>
          </div>
          <h2 className="illustration-title">Quality Healthcare, Simplified</h2>
          <p className="illustration-subtitle">
            Book appointments with trusted doctors, manage your medical records,
            and stay on top of your health — all from one secure place.
          </p>
        </div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="cross-large">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 12h-4" />
                <path d="M9 12H5" />
                <path d="M12 22v-4" />
                <path d="M12 9V5" />
              </svg>
            </div>
            <h2 className="auth-brand-title">MediSlot</h2>
            <p className="auth-brand-subtitle">{meta.badge}</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <h2>{meta.title}</h2>
            <p style={{ fontSize: "0.875rem", color: "#64748b", marginBottom: "1rem" }}>{meta.subtitle}</p>
            <p>Sign in to manage your healthcare appointments.</p>

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            <div className="field-group">
              <label className="field-label" htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@clinic.com"
                autoComplete="email"
              />
            </div>

            <div className="field-group password-input-wrapper">
              <label className="field-label" htmlFor="password">Password</label>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className="input"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>

            <label className="remember-me">
              <input type="checkbox" defaultChecked />
              Remember me
            </label>

            <button
              type="submit"
              className="btn btn-primary btn-login"
              disabled={loading}
            >
              {loading ? <span>Signing in…</span> : "Sign In"}
            </button>
          </form>

          <div className="auth-footer">
            Don&apos;t have an account? Contact your clinic administrator to get started.
          </div>
        </div>
      </div>
    </div>
  );
}
