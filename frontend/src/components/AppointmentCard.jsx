import React from "react";
import { formatDate } from "../utils/dateHelper";
import "../styles/components.css";

const STATUS_COLORS = {
  booked: "#2563EB",
  "checked-in": "#0E7490",
  "in-consultation": "#F59E0B",
  completed: "#16A34A",
  cancelled: "#94A3B8",
};

export default function AppointmentCard({
  id,
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <div className="appointment-card">
      <div className="card-header-row">
        <div className="appointment-info">
          <span className="appointment-number">Appointment #{appointmentNo}</span>
          <h3 className="doctor-name">{doctorName}</h3>
        </div>
        <span className={`badge badge-${status}`}>{status}</span>
      </div>

      <div className="card-meta">
        <div className="meta-item">
          <span className="meta-label">Date</span>
          <span className="meta-value">{date ? formatDate(date) : "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Time</span>
          <span className="meta-value">{timeSlot}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Visit Type</span>
          <span className="meta-value">
            {visitType === "video" ? "Video Consultation" : "In-person"}
          </span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Fee</span>
          <span className="meta-value">₹{fee}</span>
        </div>
      </div>

      <div className="card-actions">
        <div className="fee-info">
          <span className="currency">Payable:</span>
          <span className="fee-amount">₹{fee}</span>
        </div>
        {status === "booked" && (
          <button
            className="btn btn-danger btn-sm cancel-btn"
            onClick={() => onCancel(id)}
          >
            Cancel Appointment
          </button>
        )}
      </div>
    </div>
  );
}
