import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../utils/api";
import { formatDate } from "../utils/dateHelper";
import "../styles/doctor.css";
import "../styles/components.css";

const FILTER_STATUS_OPTIONS = [
  { value: "booked", label: "Booked" },
  { value: "checked-in", label: "Checked-in" },
  { value: "in-consultation", label: "In Consultation" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const NEXT_STATUS_OPTIONS = [
  { value: "checked-in", label: "Checked-in" },
  { value: "in-consultation", label: "In Consultation" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function DoctorPanel() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [draftStatuses, setDraftStatuses] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [togglingDoctorId, setTogglingDoctorId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    const handleUnauthorized = () => {
      logout();
      navigate("/");
    };

    Promise.all([
      apiFetch("/api/v1/appointments", {}, { onUnauthorized: handleUnauthorized }),
      apiFetch("/api/v1/doctors", { skipAuth: true }),
    ])
      .then(([apptData, docData]) => {
        if (cancelled) return;
        const apptList = Array.isArray(apptData?.appointments)
          ? apptData.appointments
          : Array.isArray(apptData)
            ? apptData
            : [];
        const docList = Array.isArray(docData?.doctors)
          ? docData.doctors
          : Array.isArray(docData)
            ? docData
            : [];
        setAppointments(apptList);
        setDoctors(docList);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Unable to load doctor panel data.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [logout, navigate]);

  const filteredAppointments =
    selectedStatus === "All"
      ? appointments
      : appointments.filter((a) => a.status === selectedStatus);

  const handleDraftChange = (id, value) => {
    setDraftStatuses((prev) => ({ ...prev, [id]: value }));
  };

  const updateStatus = async (id, currentStatus) => {
    const nextStatus = draftStatuses[id];
    if (!nextStatus || nextStatus === currentStatus) return;

    setUpdatingId(id);
    setError("");
    try {
      const data = await apiFetch(
        `/api/v1/appointments/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        },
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
            ? { ...a, ...(data.appointment || { status: nextStatus }) }
            : a
        )
      );
      setDraftStatuses((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch (err) {
      setError(err.message || "Failed to update appointment status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleDoctorAvailability = async (doctor) => {
    const docId = doctor._id || doctor.id;
    const nextAvailable = !doctor.isAvailable;

    setTogglingDoctorId(docId);
    setError("");
    try {
      const data = await apiFetch(
        `/api/v1/doctors/${docId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isAvailable: nextAvailable }),
        },
        {
          onUnauthorized: () => {
            logout();
            navigate("/");
          },
        }
      );

      setDoctors((prev) =>
        prev.map((d) =>
          String(d._id || d.id) === String(docId)
            ? { ...d, ...(data.doctor || { isAvailable: nextAvailable }) }
            : d
        )
      );
    } catch (err) {
      setError(err.message || "Failed to update doctor availability.");
    } finally {
      setTogglingDoctorId(null);
    }
  };

  if (loading) {
    return (
      <div className="doctor-panel">
        <div className="doctor-header">
          <h1 className="doctor-title">Doctor Panel</h1>
          <p className="doctor-subtitle">
            Manage your appointments and update patient visit statuses.
          </p>
        </div>
        <div className="empty-state">
          <div className="spinner" />
          <p className="empty-subtitle" style={{ marginTop: "1rem" }}>
            Loading appointments and doctor availability…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="doctor-panel">
      <div className="doctor-header">
        <h1 className="doctor-title">Doctor Panel</h1>
        <p className="doctor-subtitle">
          Manage your appointments and update patient visit statuses.
        </p>
      </div>

      <div className="doctor-welcome">
        <div className="welcome-text">
          Welcome back, Doctor. Here&apos;s your schedule and clinic availability.
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="doctor-stats">
        <div className="stat-card today">
          <span className="stat-number">{appointments.length}</span>
          <span className="stat-label">Total Appointments</span>
        </div>
        <div className="stat-card pending">
          <span className="stat-number">
            {appointments.filter((a) => a.status === "booked").length}
          </span>
          <span className="stat-label">Pending</span>
        </div>
        <div className="stat-card completed">
          <span className="stat-number">
            {appointments.filter((a) => a.status === "completed").length}
          </span>
          <span className="stat-label">Completed</span>
        </div>
      </div>

      <div className="appointments-section">
        <div className="section-header">
          <span className="section-title">Appointment Management</span>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="status-select"
          >
            <option value="All">All Statuses</option>
            {FILTER_STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="status-update-form">
          {filteredAppointments.length > 0 ? (
            filteredAppointments.map((a) => {
              const apptId = a._id || a.id;
              const patientName = a.patientName || a.patient?.name || "Patient";
              const doctorName = a.doctorName || a.doctor?.name || "Doctor";
              const selectedNext = draftStatuses[apptId] ?? "";

              return (
                <div key={apptId} className="appointment-card">
                  <div className="card-header-row">
                    <div className="appointment-info">
                      <span className="appointment-number">
                        Appointment #{a.appointmentNo || apptId}
                      </span>
                      <h3 className="doctor-name">
                        {patientName} — {doctorName}
                      </h3>
                    </div>
                    <span className={`badge badge-${a.status}`}>{a.status}</span>
                  </div>
                  <div className="card-meta">
                    <div className="meta-item">
                      <span className="meta-label">Date</span>
                      <span className="meta-value">
                        {a.date ? formatDate(a.date) : "—"}
                      </span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Time</span>
                      <span className="meta-value">{a.timeSlot || "—"}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Visit Type</span>
                      <span className="meta-value">
                        {a.visitType === "video" ? "Video Consultation" : "In-person"}
                      </span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Fee</span>
                      <span className="meta-value">₹{a.fee ?? 0}</span>
                    </div>
                  </div>
                  <div className="card-actions">
                    <select
                      value={selectedNext}
                      onChange={(e) => handleDraftChange(apptId, e.target.value)}
                      className="status-select"
                    >
                      <option value="" disabled>
                        Select next status
                      </option>
                      {NEXT_STATUS_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-primary update-btn"
                      disabled={
                        updatingId === apptId ||
                        !selectedNext ||
                        selectedNext === a.status
                      }
                      onClick={() => updateStatus(apptId, a.status)}
                    >
                      {updatingId === apptId ? "Updating…" : "Update"}
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h2 className="empty-title">No Appointments</h2>
              <p className="empty-subtitle">
                No appointments match the selected filter.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="appointments-section" style={{ marginTop: "var(--space-8)" }}>
        <div className="section-header">
          <span className="section-title">Doctor Availability</span>
        </div>
        <div className="status-update-form">
          {doctors.length > 0 ? (
            doctors.map((d) => {
              const docId = d._id || d.id;
              return (
                <div key={docId} className="appointment-card">
                  <div className="card-header-row">
                    <div className="appointment-info">
                      <span className="appointment-number">
                        {d.specialization || "General Practice"}
                      </span>
                      <h3 className="doctor-name">{d.name}</h3>
                    </div>
                    <span
                      className={`badge ${
                        d.isAvailable ? "badge-completed" : "badge-cancelled"
                      }`}
                    >
                      {d.isAvailable ? "Available" : "Unavailable"}
                    </span>
                  </div>
                  <div className="card-actions">
                    <div className="fee-info">
                      <span className="currency">Consultation Fee:</span>
                      <span className="fee-amount">₹{d.consultationFee ?? 0}</span>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        d.isAvailable ? "btn-ghost" : "btn-primary"
                      }`}
                      disabled={togglingDoctorId === docId}
                      onClick={() => toggleDoctorAvailability(d)}
                    >
                      {togglingDoctorId === docId
                        ? "Saving…"
                        : d.isAvailable
                          ? "Mark Unavailable"
                          : "Mark Available"}
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty-state">
              <h2 className="empty-title">No Doctors Found</h2>
              <p className="empty-subtitle">
                Unable to display doctor availability right now.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
