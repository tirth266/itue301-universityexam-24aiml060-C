import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../utils/api";
import "../styles/booking.css";

const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
];

const VISIT_TYPES = ["in-person", "video"];

export default function BookAppointmentPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [visitType, setVisitType] = useState("in-person");
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [appointmentNo, setAppointmentNo] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setDoctorsLoading(true);
    apiFetch("/api/v1/doctors", { skipAuth: true })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data?.doctors)
          ? data.doctors
          : Array.isArray(data)
            ? data
            : [];
        setDoctors(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Unable to load doctors. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setDoctorsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedDoctor = doctors.find((d) => String(d._id) === doctorId) || doctors.find((d) => String(d.id) === doctorId);

  let fee = 0;
  if (selectedDoctor) {
    fee = visitType === "video" ? Math.round(selectedDoctor.consultationFee * 0.8) : selectedDoctor.consultationFee;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    submittingRef.current = true;
    setLoading(true);
    setError("");
    setSuccess("");
    setAppointmentNo(null);

    try {
      const data = await apiFetch(
        "/api/v1/appointments",
        {
          method: "POST",
          body: JSON.stringify({
            doctorId,
            date,
            timeSlot,
            visitType,
          }),
        },
        {
          onUnauthorized: () => {
            logout();
            navigate("/");
          },
        }
      );

      setSuccess(data.message || "Appointment booked successfully");
      setAppointmentNo(data.appointmentNo || data.appointment?.appointmentNo || null);
    } catch (err) {
      if (err.status === 409) {
        setError("This doctor is already booked for this time slot. Please select another available slot.");
      } else {
        setError(err.message || "An error occurred while booking the appointment");
      }
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const isFormValid = Boolean(doctorId && date && timeSlot);

  return (
    <div className="booking-page">
      <div className="booking-card">
        <div className="booking-header">
          <h1 className="booking-title">Book Your Appointment</h1>
          <p className="booking-subtitle">
            Select a doctor, choose your preferred time, and confirm your visit.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="alert alert-success" role="alert">
            {success} {appointmentNo ? `(Appointment #${appointmentNo})` : ""}
          </div>
        )}

        <form onSubmit={handleSubmit} className="book-form">
          <div className="doctor-select-group">
            <label className="field-label">Select Doctor</label>
            <select
              id="doctor"
              className="select"
              required
              disabled={doctorsLoading}
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
            >
              <option value="">
                {doctorsLoading ? "Loading doctors…" : "Choose a doctor"}
              </option>
              {doctors.map((d) => (
                <option
                  key={d._id || d.id}
                  value={d._id || d.id}
                  disabled={!d.isAvailable}
                >
                  {d.name} — {d.specialization || "General Practice"}
                  {!d.isAvailable ? " (Unavailable)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="field-group">
              <label className="field-label">Date</label>
              <input
                id="date"
                type="date"
                className="input"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toLocaleDateString("en-CA")}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Time Slot</label>
              <div className="time-slots">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={`time-slot ${timeSlot === slot ? "selected" : ""} ${!date ? "disabled" : ""}`}
                    onClick={() => date && setTimeSlot(slot)}
                    disabled={!date}
                  >
                    {slot}
                  </button>
                ))}
              </div>
              {!date && (
                <p className="text-sm text-secondary">
                  Please select a date first to view available time slots.
                </p>
              )}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Visit Type</label>
            <div className="visit-type-group">
              <button
                type="button"
                className={`visit-type-btn ${visitType === "in-person" ? "active" : ""}`}
                onClick={() => setVisitType("in-person")}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: "-1px" }}>
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                In-person
              </button>
              <button
                type="button"
                className={`visit-type-btn ${visitType === "video" ? "active" : ""}`}
                onClick={() => setVisitType("video")}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: "-1px" }}>
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
                Video Consultation
              </button>
            </div>
          </div>

          <div className="fee-summary">
            <div className="fee-row">
              <span>Consultation fee</span>
              <span>
                ₹{selectedDoctor ? selectedDoctor.consultationFee : 0}
              </span>
            </div>
            {visitType === "video" && (
              <div className="fee-row">
                <span>Video consultation discount (20%)</span>
                <span>- ₹{selectedDoctor ? Math.round(selectedDoctor.consultationFee * 0.2) : 0}</span>
              </div>
            )}
            <div className="fee-row total">
              <span>Payable</span>
              <span>₹{fee}</span>
            </div>
          </div>

          <div className="booking-summary">
            <h3 className="summary-title">Booking Summary</h3>
            <div className="summary-item">
              <span className="summary-label">Doctor</span>
              <span className="summary-value">
                {selectedDoctor ? selectedDoctor.name : "—"}
              </span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Date</span>
              <span className="summary-value">{date || "—"}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Time</span>
              <span className="summary-value">{timeSlot || "—"}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Visit Type</span>
              <span className="summary-value">
                {visitType === "video" ? "Video Consultation" : "In-person"}
              </span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Fee</span>
              <span className="summary-value">₹{fee}</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={loading || !isFormValid}
          >
            {loading ? "Confirming…" : "Confirm Appointment"}
          </button>
        </form>
      </div>
    </div>
  );
}
