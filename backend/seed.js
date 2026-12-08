require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./models/User");
const Doctor = require("./models/Doctor");

const SEED_PASSWORD = "DevPass123!";

const seedUsers = [
  {
    name: "Dev Patient",
    email: "dev.patient@medislot.local",
    password: SEED_PASSWORD,
    phone: "555-0100",
    role: "patient",
  },
  {
    name: "Dev Doctor",
    email: "dev.doctor@medislot.local",
    password: SEED_PASSWORD,
    phone: "555-0200",
    role: "doctor",
  },
];

const seedDoctors = [
  {
    name: "Dev Doctor",
    specialization: "Cardiology",
    consultationFee: 800,
    isAvailable: true,
  },
];

const run = async () => {
  if (process.env.NODE_ENV === "production") {
    console.log("Skipping seed in production environment");
    process.exit(0);
  }

  const conn = await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 15000,
  });

  try {
    for (const data of seedUsers) {
      const existing = await User.findOne({ email: data.email });
      if (existing) {
        console.log(`User already exists, skipping: ${data.email}`);
        continue;
      }
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(data.password, salt);
      const user = await User.create({
        name: data.name,
        email: data.email,
        password: hashedPassword,
        phone: data.phone,
        role: data.role,
      });
      console.log(`Created user: ${data.email} (id: ${user._id})`);
    }

    for (const data of seedDoctors) {
      const doctorUser = await User.findOne({ email: "dev.doctor@medislot.local" });
      if (!doctorUser) {
        console.log("Doctor user not found, cannot link doctor record");
        continue;
      }
      const existingDoctor = await Doctor.findOne({ userId: doctorUser._id });
      if (existingDoctor) {
        console.log(`Doctor record already exists, skipping: ${data.name}`);
        continue;
      }
      const doctor = await Doctor.create({
        name: data.name,
        specialization: data.specialization,
        consultationFee: data.consultationFee,
        isAvailable: data.isAvailable,
        userId: doctorUser._id,
      });
      console.log(`Created doctor: ${data.name} (id: ${doctor._id})`);
    }

    console.log("Seed complete");
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
