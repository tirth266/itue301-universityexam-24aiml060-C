const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const dotenv = require("dotenv");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");

// Load env from backend/.env if present, then force an isolated *_test database
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const baseMongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/medislot";
const testMongoUri = (() => {
  const url = new URL(baseMongoUri);
  const dbName = url.pathname.replace(/^\//, "") || "medislot";
  url.pathname = dbName.endsWith("_test") ? `/${dbName}` : `/${dbName}_test`;
  return url.toString();
})();

process.env.MONGO_URI = testMongoUri;
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "integration_test_jwt_secret";
}

const connectDB = require("../config/db");
const app = require("../server");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");

const getFutureDate = (daysAhead = 2) => {
  const d = new Date(Date.now() + daysAhead * 86400000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

describe("MediSlot Backend Integration Tests", () => {
  let server;
  let baseUrl;

  let doctorUser;
  let doctorToken;
  let availableDoctor;
  let unavailableDoctor;

  let patient1Token;
  let patient1Id;
  let patient2Token;

  let inPersonAppointmentId;
  let rebookableAppointmentId;
  const testDate = getFutureDate(2);

  before(async () => {
    await connectDB();
    assert.ok(
      mongoose.connection.name.endsWith("_test"),
      `Refusing to run tests against non-test database: ${mongoose.connection.name}`
    );

    await mongoose.connection.dropDatabase();
    await Appointment.syncIndexes();

    const hashedPassword = await bcrypt.hash("DoctorPass123!", 10);
    doctorUser = await User.create({
      name: "Dr. Test Clinician",
      email: "doctor.test@medislot.local",
      password: hashedPassword,
      role: "doctor",
    });

    availableDoctor = await Doctor.create({
      name: "Dr. Test Clinician",
      specialization: "Cardiology",
      consultationFee: 750,
      isAvailable: true,
      userId: doctorUser._id,
    });

    unavailableDoctor = await Doctor.create({
      name: "Dr. Unavailable Clinician",
      specialization: "Neurology",
      consultationFee: 900,
      isAvailable: false,
    });

    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      assert.ok(
        mongoose.connection.name.endsWith("_test"),
        `Refusing to drop non-test database: ${mongoose.connection.name}`
      );
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("1. Backend app loads & GET /health returns 200 { success: true, status: 'ok' }", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { success: true, status: "ok" });
  });

  it("2. MongoDB connection succeeds to the isolated test DB", () => {
    assert.equal(mongoose.connection.readyState, 1);
    assert.ok(mongoose.connection.name.endsWith("_test"));
  });

  it("3. CORS preflight / headers allow http://localhost:5173 with Authorization and Content-Type", async () => {
    const res = await fetch(`${baseUrl}/api/v1/doctors`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "Authorization, Content-Type",
      },
    });
    assert.ok(res.status === 200 || res.status === 204);
    assert.equal(res.headers.get("access-control-allow-origin"), "http://localhost:5173");
    const allowHeaders = (res.headers.get("access-control-allow-headers") || "").toLowerCase();
    assert.ok(allowHeaders.includes("authorization"));
    assert.ok(allowHeaders.includes("content-type"));
  });

  it("4. GET /api/v1/doctors returns 200 { success: true, doctors: [...] } (public)", async () => {
    const res = await fetch(`${baseUrl}/api/v1/doctors`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.doctors));
    assert.equal(body.doctors.length, 2);
  });

  it("5. POST /api/v1/auth/register creates a patient, returns 201 with token and user._id (and NO password field)", async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Patient One",
        email: "patient1@medislot.local",
        password: "PatientPass123!",
        phone: "555-0101",
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.token);
    assert.ok(body.user._id);
    assert.equal(body.user.role, "patient");
    assert.equal("password" in body.user, false);
    patient1Token = body.token;
    patient1Id = body.user._id;

    // Register a second patient for cross-patient authorization tests
    const res2 = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Patient Two",
        email: "patient2@medislot.local",
        password: "PatientPass123!",
      }),
    });
    assert.equal(res2.status, 201);
    const body2 = await res2.json();
    patient2Token = body2.token;
  });

  it("6. POST /api/v1/auth/login succeeds (200) with valid credentials, returns token and user: { _id, name, email, role }", async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "patient1@medislot.local",
        password: "PatientPass123!",
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.token);
    assert.equal(body.user._id, patient1Id);
    assert.equal(body.user.name, "Patient One");
    assert.equal(body.user.email, "patient1@medislot.local");
    assert.equal(body.user.role, "patient");
    assert.equal("password" in body.user, false);

    // Log in seeded doctor for doctor-role tests
    const docRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "doctor.test@medislot.local",
        password: "DoctorPass123!",
      }),
    });
    assert.equal(docRes.status, 200);
    const docBody = await docRes.json();
    assert.equal(docBody.user.role, "doctor");
    doctorToken = docBody.token;
  });

  it("7. POST /api/v1/auth/login fails (401) with invalid credentials", async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "patient1@medislot.local",
        password: "WrongPassword!",
      }),
    });
    assert.equal(res.status, 401);
  });

  it("8. Protected endpoint without JWT (GET /api/v1/appointments/my) returns 401", async () => {
    const res = await fetch(`${baseUrl}/api/v1/appointments/my`);
    assert.equal(res.status, 401);
  });

  it("9. Protected endpoint with invalid JWT returns 401", async () => {
    const res = await fetch(`${baseUrl}/api/v1/appointments/my`, {
      headers: { Authorization: "Bearer invalid.jwt.token" },
    });
    assert.equal(res.status, 401);
  });

  it("10. Patient accessing doctor-only endpoints returns 403", async () => {
    const fakeApptId = new mongoose.Types.ObjectId().toString();

    const patchDoctorRes = await fetch(`${baseUrl}/api/v1/doctors/${availableDoctor._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patient1Token}` },
    });
    assert.equal(patchDoctorRes.status, 403);

    const getApptsRes = await fetch(`${baseUrl}/api/v1/appointments`, {
      headers: { Authorization: `Bearer ${patient1Token}` },
    });
    assert.equal(getApptsRes.status, 403);

    const patchStatusRes = await fetch(`${baseUrl}/api/v1/appointments/${fakeApptId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patient1Token}`,
      },
      body: JSON.stringify({ status: "checked-in" }),
    });
    assert.equal(patchStatusRes.status, 403);
  });

  it("12. Appointment booking (POST /api/v1/appointments): fees, appointmentNo, and unavailable doctor", async () => {
    // In-person fee equals consultationFee (ignores client-sent fee)
    const inPersonRes = await fetch(`${baseUrl}/api/v1/appointments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patient1Token}`,
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "09:00",
        visitType: "in-person",
        fee: 1,
      }),
    });
    assert.equal(inPersonRes.status, 201);
    const inPersonBody = await inPersonRes.json();
    assert.ok(inPersonBody.appointmentNo);
    assert.equal(inPersonBody.appointment.fee, availableDoctor.consultationFee);
    inPersonAppointmentId = inPersonBody.appointment._id;

    // Video fee equals Math.round(consultationFee * 0.8)
    const videoRes = await fetch(`${baseUrl}/api/v1/appointments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patient1Token}`,
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "09:30",
        visitType: "video",
        fee: 1,
      }),
    });
    assert.equal(videoRes.status, 201);
    const videoBody = await videoRes.json();
    assert.ok(videoBody.appointmentNo);
    assert.equal(videoBody.appointment.fee, Math.round(availableDoctor.consultationFee * 0.8));
    rebookableAppointmentId = videoBody.appointment._id;

    // Booking an unavailable doctor returns 400
    const unavailRes = await fetch(`${baseUrl}/api/v1/appointments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patient1Token}`,
      },
      body: JSON.stringify({
        doctorId: unavailableDoctor._id,
        date: testDate,
        timeSlot: "10:00",
        visitType: "in-person",
      }),
    });
    assert.equal(unavailRes.status, 400);
  });

  it("13. Duplicate active booking for same (doctorId, date, timeSlot) returns 409", async () => {
    const dupRes = await fetch(`${baseUrl}/api/v1/appointments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patient2Token}`,
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "09:00",
        visitType: "in-person",
      }),
    });
    assert.equal(dupRes.status, 409);
  });

  it("14. GET /api/v1/appointments/my returns patient's appointments with doctorName and doctor.name", async () => {
    const res = await fetch(`${baseUrl}/api/v1/appointments/my`, {
      headers: { Authorization: `Bearer ${patient1Token}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.appointments));
    assert.equal(body.appointments.length, 2);
    for (const appt of body.appointments) {
      assert.equal(appt.doctorName, availableDoctor.name);
      assert.equal(appt.doctor.name, availableDoctor.name);
    }
  });

  it("15. Unauthorized cancellation by a different patient returns 403", async () => {
    const res = await fetch(`${baseUrl}/api/v1/appointments/${rebookableAppointmentId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patient2Token}` },
    });
    assert.equal(res.status, 403);
  });

  it("16. Successful cancellation returns 200, re-cancel returns 400, and re-booking succeeds (201)", async () => {
    const cancelRes = await fetch(`${baseUrl}/api/v1/appointments/${rebookableAppointmentId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patient1Token}` },
    });
    assert.equal(cancelRes.status, 200);
    const cancelBody = await cancelRes.json();
    assert.equal(cancelBody.appointment.status, "cancelled");

    // Re-cancelling an already cancelled appointment returns 400
    const recancelRes = await fetch(`${baseUrl}/api/v1/appointments/${rebookableAppointmentId}/cancel`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${patient1Token}` },
    });
    assert.equal(recancelRes.status, 400);

    // Re-booking the cancelled (doctorId, date, timeSlot) succeeds (201)
    const rebookRes = await fetch(`${baseUrl}/api/v1/appointments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${patient2Token}`,
      },
      body: JSON.stringify({
        doctorId: availableDoctor._id,
        date: testDate,
        timeSlot: "09:30",
        visitType: "video",
      }),
    });
    assert.equal(rebookRes.status, 201);
  });

  it("11. Doctor accessing doctor endpoints (GET /api/v1/appointments, PATCH /api/v1/doctors/:id, PATCH /api/v1/appointments/:id/status) returns 200", async () => {
    const listRes = await fetch(`${baseUrl}/api/v1/appointments`, {
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.success, true);
    assert.ok(Array.isArray(listBody.appointments));
    assert.ok(listBody.appointments.length >= 2);

    // Toggle availability off and back on
    const toggleOffRes = await fetch(`${baseUrl}/api/v1/doctors/${availableDoctor._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(toggleOffRes.status, 200);
    const toggleOffBody = await toggleOffRes.json();
    assert.equal(toggleOffBody.doctor.isAvailable, false);

    const toggleOnRes = await fetch(`${baseUrl}/api/v1/doctors/${availableDoctor._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${doctorToken}` },
    });
    assert.equal(toggleOnRes.status, 200);
    const toggleOnBody = await toggleOnRes.json();
    assert.equal(toggleOnBody.doctor.isAvailable, true);

    // Status update tested here for 200 and further in test 17
    const statusRes = await fetch(`${baseUrl}/api/v1/appointments/${inPersonAppointmentId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${doctorToken}`,
      },
      body: JSON.stringify({ status: "checked-in" }),
    });
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.appointment.status, "checked-in");
  });

  it("17. Appointment status transitions: valid (checked-in -> completed) returns 200; invalid returns 400", async () => {
    const completeRes = await fetch(`${baseUrl}/api/v1/appointments/${inPersonAppointmentId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${doctorToken}`,
      },
      body: JSON.stringify({ status: "completed" }),
    });
    assert.equal(completeRes.status, 200);
    const completeBody = await completeRes.json();
    assert.equal(completeBody.appointment.status, "completed");

    // Invalid transition: completed -> booked
    const backwardRes = await fetch(`${baseUrl}/api/v1/appointments/${inPersonAppointmentId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${doctorToken}`,
      },
      body: JSON.stringify({ status: "booked" }),
    });
    assert.equal(backwardRes.status, 400);

    // Invalid status string
    const invalidStrRes = await fetch(`${baseUrl}/api/v1/appointments/${inPersonAppointmentId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${doctorToken}`,
      },
      body: JSON.stringify({ status: "nonexistent-status" }),
    });
    assert.equal(invalidStrRes.status, 400);
  });
});
