import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";

const DoctorPanel = lazy(() => import("./pages/DoctorPanel"));

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <NavBar />
        <div className="app-container">
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route
              path="/book"
              element={
                <ProtectedRoute allowedRoles={["patient", "doctor"]}>
                  <BookAppointmentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute allowedRoles={["patient", "doctor"]}>
                  <MyAppointmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor"
              element={
                <ProtectedRoute allowedRoles={["doctor"]}>
                  <Suspense fallback={<div>Loading doctor tools…</div>}>
                    <DoctorPanel />
                  </Suspense>
                </ProtectedRoute>
              }
            />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
