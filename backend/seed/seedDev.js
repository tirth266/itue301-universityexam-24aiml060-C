require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("../config/db");
const User = require("../models/User");
const Doctor = require("../models/Doctor");

const DEV_ACCOUNTS = [
  {
    name: "Test Patient",
    email: "patient.verify@medislot.local",
    password: "PatientPass123!",
    role: "patient",
  },
  {
    name: "Dr. Verify Clinician",
    email: "doctor.verify@medislot.local",
    password: "DoctorPass123!",
    role: "doctor",
    specialization: "Cardiology",
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: "System Administrator",
    email: "admin.verify@medislot.local",
    password: "AdminPass123!",
    role: "admin",
  },
];

const run = async () => {
  await connectDB();

  const session = await mongoose.startSession();
  await session.withTransaction(async () => {
    for (const account of DEV_ACCOUNTS) {
      const existingUser = await User.findOne({ email: account.email }).session(session);
      if (existingUser) {
        console.log(`[seed] ${account.role}: ${account.email} already exists — skipping`);
        continue;
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(account.password, salt);

      const user = await User.create(
        [
          {
            name: account.name,
            email: account.email,
            password: hashedPassword,
            role: account.role,
          },
        ],
        { session }
      );

      const createdUser = user[0];

      if (account.role === "doctor") {
        const existingDoctor = await Doctor.findOne({ userId: createdUser._id }).session(session);
        if (!existingDoctor) {
          await Doctor.create(
            [
              {
                name: account.name,
                specialization: account.specialization,
                consultationFee: account.consultationFee,
                isAvailable: account.isAvailable,
                userId: createdUser._id,
              },
            ],
            { session }
          );
          console.log(
            `[seed] ${account.role}: ${account.email} created + Doctor profile linked (userId=${createdUser._id})`
          );
        } else {
          console.log(
            `[seed] ${account.role}: ${account.email} created — Doctor profile already linked`
          );
        }
      } else {
        console.log(`[seed] ${account.role}: ${account.email} created`);
      }
    }
  });

  await session.endSession();
  await mongoose.disconnect();
  console.log("[seed] Dev seed complete. Disconnected.");
  process.exit(0);
};

run().catch((error) => {
  console.error("[seed] Error:", error.message);
  process.exit(1);
});
