import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../utils/api";
import "../styles/doctor.css";
import "../styles/components.css";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate("/admin");
  }, [logout, navigate]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsRes, doctorsRes, usersRes] = await Promise.all([
        apiFetch("/api/v1/admin/stats", {}, { onUnauthorized: handleUnauthorized }),
        apiFetch("/api/v1/admin/doctors", {}, { onUnauthorized: handleUnauthorized }),
        apiFetch("/api/v1/admin/users", {}, { onUnauthorized: handleUnauthorized }),
      ]);
      setStats(statsRes.stats || null);
      setDoctors(Array.isArray(doctorsRes.doctors) ? doctorsRes.doctors : []);
      setUsers(Array.isArray(usersRes.users) ? usersRes.users : []);
    } catch (err) {
      if (err.status !== 401) {
        setError(err.message || "Failed to load admin dashboard");
      }
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const statusMap = stats?.statusSummary || {};

  return (
    <div className="doctor-panel">
      <div className="doctor-header">
        <div>
          <h1 className="doctor-title">Admin Dashboard</h1>
          <p className="doctor-subtitle">
            Signed in as {user?.name || "Administrator"} ({user?.email || "admin"})
          </p>
        </div>
        <div className="doctor-actions">
          <button type="button" className="btn btn-secondary" onClick={loadData} disabled={loading}>
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              logout();
              navigate("/admin");
            }}
          >
            Logout
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-state">Loading clinic statistics…</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Patients</div>
              <div className="stat-value">{stats?.totalPatients ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Doctors</div>
              <div className="stat-value">{stats?.totalDoctors ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Appointments</div>
              <div className="stat-value">{stats?.totalAppointments ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Booked</div>
              <div className="stat-value">{statusMap.booked ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completed</div>
              <div className="stat-value">{statusMap.completed ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Cancelled</div>
              <div className="stat-value">{statusMap.cancelled ?? 0}</div>
            </div>
          </div>

          <section className="doctor-section">
            <h2 className="section-title">Doctors ({doctors.length})</h2>
            <div className="appointments-list">
              {doctors.map((d) => (
                <div key={d._id} className="doctor-card">
                  <div className="doctor-card-main">
                    <strong>{d.name}</strong>
                    <span>{d.specialization}</span>
                    <span>₹{d.consultationFee}</span>
                  </div>
                  <span className={`badge ${d.isAvailable ? "badge-booked" : "badge-cancelled"}`}>
                    {d.isAvailable ? "Available" : "Unavailable"}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="doctor-section">
            <h2 className="section-title">Users ({users.length})</h2>
            <div className="appointments-list">
              {users.map((u) => (
                <div key={u._id} className="doctor-card">
                  <div className="doctor-card-main">
                    <strong>{u.name}</strong>
                    <span>{u.email}</span>
                  </div>
                  <span className="badge badge-booked">{u.role}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
