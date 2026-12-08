const mongoose = require("mongoose");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Appointment = require("../models/Appointment");

exports.getStats = async (req, res, next) => {
  try {
    const totalPatients = await User.countDocuments({ role: "patient" });
    const totalDoctors = await User.countDocuments({ role: "doctor" });
    const totalAdmins = await User.countDocuments({ role: "admin" });
    const totalAppointments = await Appointment.countDocuments();

    const statusSummary = await Appointment.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const statusMap = {};
    for (const entry of statusSummary) {
      statusMap[entry._id] = entry.count;
    }

    res.status(200).json({
      success: true,
      stats: {
        totalPatients,
        totalDoctors,
        totalAdmins,
        totalAppointments,
        statusSummary: statusMap,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select("_id name email role phone createdAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllDoctors = async (req, res, next) => {
  try {
    const doctors = await Doctor.find()
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      doctors,
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate("patientId", "name email")
      .populate("doctorId", "name specialization")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      appointments: appointments.map((a) => ({
        id: a._id,
        appointmentNo: a.appointmentNo,
        patientName: a.patientId ? a.patientId.name : "Unknown Patient",
        doctorName: a.doctorId ? a.doctorId.name : "Unknown Doctor",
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
