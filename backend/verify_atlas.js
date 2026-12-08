require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const mongoose = require("mongoose");
const User = require("./models/User");
const Doctor = require("./models/Doctor");
const Appointment = require("./models/Appointment");

(async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 15000,
    });

    console.log("=== DATABASE CONNECTION VERIFICATION ===");
    console.log("Connected database name:", conn.connection.name);
    console.log("Host:", conn.connection.host);

    await conn.connection.db.admin().command({ ping: 1 });
    console.log("Ping result: ok");

    const userCount = await User.countDocuments();
    const doctorCount = await Doctor.countDocuments();
    const appointmentCount = await Appointment.countDocuments();
    console.log("User collection accessible - count:", userCount);
    console.log("Doctor collection accessible - count:", doctorCount);
    console.log("Appointment collection accessible - count:", appointmentCount);

    const userIndexes = await User.collection.indexes();
    const doctorIndexes = await Doctor.collection.indexes();
    const appointmentIndexes = await Appointment.collection.indexes();
    console.log("User indexes:", userIndexes.map((i) => i.name));
    console.log("Doctor indexes:", doctorIndexes.map((i) => i.name));
    console.log("Appointment indexes:", appointmentIndexes.map((i) => i.name));

    const sampleUser = await User.findOne().select("-password");
    const sampleDoctor = await Doctor.findOne();
    const sampleAppointment = await Appointment.findOne();
    console.log("Sample user:", sampleUser ? sampleUser.email : "none");
    console.log("Sample doctor:", sampleDoctor ? sampleDoctor.name : "none");
    console.log("Sample appointment:", sampleAppointment ? sampleAppointment.appointmentNo : "none");

    await mongoose.disconnect();
    console.log("=== VERIFICATION COMPLETE ===");
  } catch (error) {
    const msg = error.message.replace(/mongodb\+srv:\/\/[^:]+:[^@]+@/g, "mongodb+srv://****:****@");
    console.error("VERIFICATION FAILED:", msg);
    process.exit(1);
  }
})();
