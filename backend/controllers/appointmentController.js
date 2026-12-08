const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const generateAppointmentNo = require("../utils/generateAppointmentNo");

exports.bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;
    const patientId = req.user.id;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({ success: false, message: "Doctor is currently unavailable" });
    }

    const existingActive = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: "cancelled" },
    });
    if (existingActive) {
      return res.status(409).json({ success: false, message: "This time slot is already booked" });
    }

    const fee = visitType === "video" ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;

    let appointmentNo;
    let attempt = 0;
    while (attempt < 5) {
      appointmentNo = generateAppointmentNo();
      const existing = await Appointment.findOne({ appointmentNo });
      if (!existing) break;
      attempt += 1;
    }

    const appointment = await Appointment.create({
      patientId,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: "booked",
      appointmentNo,
    });

    res.status(201).json({
      success: true,
      appointmentNo,
      message: "Appointment booked successfully",
      appointment: {
        _id: appointment._id,
        id: appointment._id,
        appointmentNo: appointment.appointmentNo,
        doctorId: appointment.doctorId,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
        visitType: appointment.visitType,
        fee: appointment.fee,
        status: appointment.status,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "This time slot is already booked" });
    }
    next(error);
  }
};

exports.getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate("doctorId", "name specialization consultationFee")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      appointments: appointments.map((a) => ({
        _id: a._id,
        id: a._id,
        appointmentNo: a.appointmentNo,
        doctorName: a.doctorId ? a.doctorId.name : "Unknown Doctor",
        doctor: a.doctorId ? { name: a.doctorId.name } : null,
        date: a.date,
        timeSlot: a.timeSlot,
        visitType: a.visitType,
        status: a.status,
        fee: a.fee,
      })),
    });
  } catch (error) {
    next(error);
  }
};

exports.getAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(403).json({ success: false, message: "Doctor profile is not linked to this account" });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .populate("patientId", "name email")
      .populate("doctorId", "name specialization consultationFee")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      appointments: appointments.map((a) => ({
        _id: a._id,
        id: a._id,
        appointmentNo: a.appointmentNo,
        patientName: a.patientId ? a.patientId.name : "Unknown Patient",
        doctorName: a.doctorId ? a.doctorId.name : "Unknown Doctor",
        doctor: a.doctorId ? { name: a.doctorId.name } : null,
        date: a.date,
        timeSlot: a.timeSlot,
        visitType: a.visitType,
        status: a.status,
        fee: a.fee,
      })),
    });
  } catch (error) {
    next(error);
  }
};

const buildAppointmentIdQuery = (id) => {
  if (mongoose.isValidObjectId(id)) {
    return { _id: id };
  }
  return { appointmentNo: id };
};

exports.cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findOne(buildAppointmentIdQuery(req.params.id));

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    if (String(appointment.patientId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: "Not authorized to cancel this appointment" });
    }

    if (appointment.status !== "booked") {
      return res.status(400).json({ success: false, message: "Only booked appointments can be cancelled" });
    }

    appointment.status = "cancelled";
    await appointment.save();

    res.status(200).json({
      success: true,
      message: "Appointment cancelled",
      appointment: {
        _id: appointment._id,
        id: appointment._id,
        appointmentNo: appointment.appointmentNo,
        status: appointment.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

const VALID_STATUSES = ["booked", "checked-in", "in-consultation", "completed", "cancelled"];
const VALID_TRANSITIONS = {
  booked: ["checked-in", "in-consultation", "completed", "cancelled"],
  "checked-in": ["in-consultation", "completed", "cancelled"],
  "in-consultation": ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid appointment status" });
    }

    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) {
      return res.status(403).json({ success: false, message: "Doctor profile is not linked to this account" });
    }

    const appointment = await Appointment.findOne(buildAppointmentIdQuery(req.params.id));
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    if (String(appointment.doctorId) !== String(doctor._id)) {
      return res.status(403).json({ success: false, message: "Not authorized to update this appointment" });
    }

    const allowedNext = VALID_TRANSITIONS[appointment.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status transition from ${appointment.status} to ${status}` });
    }

    appointment.status = status;
    await appointment.save();

    res.status(200).json({
      success: true,
      message: "Appointment status updated",
      appointment: {
        _id: appointment._id,
        id: appointment._id,
        appointmentNo: appointment.appointmentNo,
        status: appointment.status,
      },
    });
  } catch (error) {
    next(error);
  }
};
