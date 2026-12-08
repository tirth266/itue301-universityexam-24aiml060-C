import { formatDate } from "../utils/dateHelper";

const STATUS_COLORS = {
  booked: "#1a73e8",
  "checked-in": "#00897b",
  "in-consultation": "#f9a825",
  completed: "#2e7d32",
  cancelled: "#757575",
};

export default function AppointmentCard({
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
      <div className="card-header">
        <span className="appointment-no">Appointment #{appointmentNo}</span>
        <span className={`status-badge ${status}`} style={{ color: STATUS_COLORS[status] || "#333" }}>
          {status}
        </span>
      </div>
      <div className="card-body">
        <p><strong>Doctor:</strong> {doctorName}</p>
        <p><strong>Date:</strong> {formatDate(date)}</p>
        <p><strong>Time Slot:</strong> {timeSlot}</p>
        <p><strong>Visit Type:</strong> {visitType}</p>
        <p><strong>Fee:</strong> ₹{fee}</p>
      </div>
      <div className="card-footer">
        {visitType === "video" && (
          <video className="video-placeholder" controls>
            <source src="#" type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        )}
        {status === "booked" && (
          <button className="btn-cancel" onClick={() => onCancel(appointmentNo)}>
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
