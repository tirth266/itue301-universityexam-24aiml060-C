import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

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
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [visitType, setVisitType] = useState("in-person");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [appointmentNo, setAppointmentNo] = useState(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/v1/doctors`)
      .then((res) => res.json())
      .then((data) => setDoctors(data.doctors || data || []))
      .catch(() => setError("Unable to load doctors. Please try again."));
  }, []);

  const selectedDoctor = doctors.find((d) => String(d._id) === doctorId) || doctors.find((d) => String(d.id) === doctorId);

  let fee = 0;
  if (selectedDoctor) {
    fee = visitType === "video" ? Math.round(selectedDoctor.consultationFee * 0.8) : selectedDoctor.consultationFee;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");
    setAppointmentNo(null);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
          fee,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to book appointment");
        setLoading(false);
        return;
      }

      setSuccess(data.message || "Appointment booked successfully");
      setAppointmentNo(data.appointmentNo || data.appointment?.appointmentNo || null);
      setLoading(false);
    } catch (err) {
      setError("An error occurred while booking the appointment");
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h2>Book Appointment</h2>
      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success} {appointmentNo ? `(Appointment #${appointmentNo})` : ""}</div>}
      <form onSubmit={handleSubmit} className="book-form">
        <div className="form-group">
          <label htmlFor="doctor">Doctor</label>
          <select id="doctor" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            <option value="">Select a doctor</option>
            {doctors.map((d) => (
              <option key={d._id || d.id} value={d._id || d.id}>
                {d.name} - ₹{d.consultationFee}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="date">Date</label>
          <input id="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="timeSlot">Time Slot</label>
          <select id="timeSlot" required value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
            <option value="">Select a time slot</option>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="visitType">Visit Type</label>
          <select id="visitType" required value={visitType} onChange={(e) => setVisitType(e.target.value)}>
            {VISIT_TYPES.map((vt) => (
              <option key={vt} value={vt}>
                {vt}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group fee-display">
          <strong>Payable fee: ₹{fee}</strong>
        </div>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Booking…" : "Book Appointment"}
        </button>
      </form>
    </div>
  );
}
