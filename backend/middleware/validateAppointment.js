const mongoose = require("mongoose");

const VALID_TIME_SLOTS = [
  "09:00", "09:30",
  "10:00", "10:30",
  "11:00", "11:30",
  "12:00", "12:30",
];

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: "Invalid doctorId" });
  }

  if (!date || typeof date !== "string") {
    return res.status(400).json({ success: false, message: "Invalid date" });
  }

  let normalizedDate;
  const ymdMatch = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const checkDate = new Date(year, month - 1, day);
    if (
      checkDate.getFullYear() !== year ||
      checkDate.getMonth() !== month - 1 ||
      checkDate.getDate() !== day
    ) {
      return res.status(400).json({ success: false, message: "Invalid date" });
    }
    normalizedDate = `${ymdMatch[1]}-${ymdMatch[2]}-${ymdMatch[3]}`;
  } else {
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid date" });
    }
    normalizedDate = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
  }

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (normalizedDate < todayStr) {
    return res.status(400).json({ success: false, message: "Date cannot be in the past" });
  }

  req.body.date = normalizedDate;

  if (!VALID_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: "Invalid timeSlot" });
  }

  if (visitType !== "in-person" && visitType !== "video") {
    return res.status(400).json({ success: false, message: "Invalid visitType" });
  }

  next();
};

module.exports = validateAppointment;
