import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/navbar.css";

const CrossIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 12h-4" />
    <path d="M9 12H5" />
    <path d="M12 22v-4" />
    <path d="M12 9V5" />
  </svg>
);

export default function NavBar() {
  const { token, role, user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const navLinks = token
    ? [
        { path: "/book", label: "Book Appointment", roles: ["patient"] },
        { path: "/my-appointments", label: "My Appointments", roles: ["patient"] },
        { path: "/doctor/dashboard", label: "Doctor Dashboard", roles: ["doctor"] },
        { path: "/admin/dashboard", label: "Admin Dashboard", roles: ["admin"] },
      ]
    : [
        { path: "/patient", label: "Patient Portal" },
        { path: "/doctor", label: "Doctor Portal" },
        { path: "/admin", label: "Admin Portal" },
      ];

  const [mobileOpen, setMobileOpen] = React.useState(false);

  const filteredLinks = token
    ? navLinks.filter((l) => !l.roles || l.roles.includes(role))
    : navLinks.filter((l) => !l.roles);

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" onClick={() => setMobileOpen(false)}>
          <div className="cross-icon">
            <CrossIcon />
          </div>
          MediSlot
        </Link>

        <button
          className="mobile-menu-button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div
          className={`mobile-menu ${mobileOpen ? "" : "hidden"}`}
        >
          {filteredLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`mobile-link ${isActive(link.path) ? "active" : ""}`}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {token && (
            <>
              <div className="mobile-divider" />
              <div
                className="mobile-link"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
              >
                Logout
              </div>
            </>
          )}
        </div>

        {!mobileOpen && (
          <div className="navbar-links">
            {filteredLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`navbar-link ${isActive(link.path) ? "active" : ""}`}
              >
                {link.label}
              </Link>
            ))}
            {token && (
              <div className="navbar-user">
                <span className="user-greeting">
                  {user ? user.name || user.email : "User"}
                </span>
                <div className="user-avatar">
                  {(user && user.name ? user.name.charAt(0) : (user && user.email ? user.email.charAt(0) : "U")).toUpperCase()}
                </div>
                <button className="btn-logout" onClick={logout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
