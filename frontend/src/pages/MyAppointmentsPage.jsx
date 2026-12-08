import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import AppointmentCard from "../components/AppointmentCard";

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

    fetch(`${import.meta.env.VITE_API_URL}/api/v1/appointments/my`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          logout();
          navigate("/");
          return;
        }
        if (!res.ok) {
          throw new Error("Unable to load your appointments. Please try again.");
        }
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setAppointments(data.appointments || data || []);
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

  const handleCancel = async (id) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/appointments/${id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Cancellation failed");
        return;
      }
      setAppointments((prev) =>
        prev.map((a) => (String(a._id) === id || String(a.id) === id ? { ...a, ...data.appointment } : a))
      );
    } catch (err) {
      setError("Cancellation failed. Please try again.");
    }
  };

  if (loading) return <div className="loading">Loading your appointments…</div>;
  if (error) return <div className="error-message">{error}</div>;

  return (
    <div className="page">
      <h2>My Appointments</h2>
      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Visit Type</label>
          <select value={visitTypeFilter} onChange={(e) => setVisitTypeFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </div>
      </div>
      {filtered.length === 0 && <p>No appointments found.</p>}
      {filtered.map((a) => (
        <AppointmentCard
          key={a._id || a.id}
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
  );
}
