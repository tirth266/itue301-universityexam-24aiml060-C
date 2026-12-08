const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");

exports.getDoctors = async (req, res, next) => {
  try {
    const doctors = await Doctor.find().select("name specialization consultationFee isAvailable");
    res.status(200).json({ success: true, doctors });
  } catch (error) {
    next(error);
  }
};

exports.toggleAvailability = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid doctor ID" });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found" });
    }

    if (doctor.userId && String(doctor.userId) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: "Not authorized to update this doctor" });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    res.status(200).json({
      success: true,
      message: `Doctor availability ${doctor.isAvailable ? "enabled" : "disabled"}`,
      doctor: {
        _id: doctor._id,
        id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        isAvailable: doctor.isAvailable,
      },
    });
  } catch (error) {
    next(error);
  }
};
