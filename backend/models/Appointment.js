const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
    date: { type: String, required: true },
    timeSlot: { type: String, required: true },
    visitType: { type: String, enum: ["in-person", "video"], required: true },
    fee: { type: Number, required: true },
    status: {
      type: String,
      enum: ["booked", "checked-in", "in-consultation", "completed", "cancelled"],
      default: "booked",
    },
    appointmentNo: { type: String, unique: true },
  },
  { timestamps: true }
);

appointmentSchema.index({ patientId: 1 });
appointmentSchema.index({ doctorId: 1 });
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["booked", "checked-in", "in-consultation", "completed"] },
    },
  }
);

module.exports = mongoose.model("Appointment", appointmentSchema);
