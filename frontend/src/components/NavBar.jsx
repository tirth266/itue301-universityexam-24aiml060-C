import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function NavBar() {
  const { token, role, logout } = useAuth();

  return (
    <nav className="navbar">
      <div className="navbar-brand">MediSlot</div>
      <div className="navbar-links">
        {!token ? (
          <Link to="/">Login</Link>
        ) : (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
            {role === "doctor" && <Link to="/doctor">Doctor Panel</Link>}
            <button className="btn-logout" onClick={logout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
