import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import AppointmentCard from "../components/AppointmentCard";
import { apiFetch } from "../utils/api";
import "../styles/appointments.css";
import "../styles/components.css";

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [visitTypeFilter, setVisitTypeFilter] = useState("All");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    apiFetch(
      "/api/v1/appointments/my",
      {},
      {
        onUnauthorized: () => {
          logout();
          navigate("/");
        },
      }
    )
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data?.appointments)
          ? data.appointments
          : Array.isArray(data)
            ? data
            : [];
        setAppointments(list);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Unable to load your appointments. Please try again.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, logout, navigate]);

  const filtered = appointments.filter((a) => {
    const statusMatch = statusFilter === "All" || a.status === statusFilter;
    const typeMatch = visitTypeFilter === "All" || a.visitType === visitTypeFilter;
    return statusMatch && typeMatch;
  });

  const totalCount = appointments.length;
  const bookedCount = appointments.filter((a) => a.status === "booked").length;
  const completedCount = appointments.filter((a) => a.status === "completed").length;
  const cancelledCount = appointments.filter((a) => a.status === "cancelled").length;

  const handleCancel = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }
    try {
      const data = await apiFetch(
        `/api/v1/appointments/${id}/cancel`,
        { method: "PATCH" },
        {
          onUnauthorized: () => {
            logout();
            navigate("/");
          },
        }
      );
      setAppointments((prev) =>
        prev.map((a) =>
          String(a._id || a.id) === String(id)
            ? { ...a, ...(data.appointment || { status: "cancelled" }) }
            : a
        )
      );
      setError("");
    } catch (err) {
      setError(err.message || "Cancellation failed. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="appointments-page">
        <div className="appointments-header">
          <h1 className="appointments-title">My Appointments</h1>
          <p className="appointments-subtitle">Track and manage your upcoming visits.</p>
        </div>
        <div className="loading-container">
          <div className="spinner" />
          <p className="text-secondary mt-4">Loading your appointments…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="appointments-page">
      <div className="appointments-header">
        <h1 className="appointments-title">My Appointments</h1>
        <p className="appointments-subtitle">
          Track and manage your upcoming healthcare visits.
        </p>
      </div>

      <div className="summary-grid">
        <div className="summary-card primary">
          <span className="summary-number">{totalCount}</span>
          <span className="summary-label">Total Appointments</span>
        </div>
        <div className="summary-card">
          <span className="summary-number">{bookedCount}</span>
          <span className="summary-label">Upcoming</span>
        </div>
        <div className="summary-card">
          <span className="summary-number">{completedCount}</span>
          <span className="summary-label">Completed</span>
        </div>
        <div className="summary-card">
          <span className="summary-number">{cancelledCount}</span>
          <span className="summary-label">Cancelled</span>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="filters-card">
        <div className="filters-row">
          <div className="filter-group">
            <label className="field-label">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="select"
            >
              <option value="All">All Statuses</option>
              <option value="booked">Booked</option>
              <option value="checked-in">Checked-in</option>
              <option value="in-consultation">In Consultation</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="filter-group">
            <label className="field-label">Visit Type</label>
            <select
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
              className="select"
            >
              <option value="All">All Types</option>
              <option value="in-person">In-person</option>
              <option value="video">Video</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="8" />
              <polyline points="12 5 12 11 16 15" />
            </svg>
          </div>
          <h2 className="empty-title">No Appointments Found</h2>
          <p className="empty-subtitle">
            You don&apos;t have any appointments matching your filters. Book a new
            appointment to get started.
          </p>
        </div>
      ) : (
        <div className="appointments-list">
          {filtered.map((a) => (
            <AppointmentCard
              key={a._id || a.id}
              id={a._id || a.id}
              appointmentNo={a.appointmentNo || a._id || a.id}
              doctorName={a.doctorName || (a.doctor && a.doctor.name) || "Doctor"}
              date={a.date}
              timeSlot={a.timeSlot}
              visitType={a.visitType}
              status={a.status}
              fee={a.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
