const express = require("express");
const router = express.Router();
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateAppointment = require("../middleware/validateAppointment");
const appointmentController = require("../controllers/appointmentController");

router.get("/", authGuard, authorize("doctor"), appointmentController.getAppointments);
router.post("/", authGuard, authorize("patient"), validateAppointment, appointmentController.bookAppointment);
router.get("/my", authGuard, authorize("patient"), appointmentController.getMyAppointments);
router.patch("/:id/cancel", authGuard, appointmentController.cancelAppointment);
router.patch("/:id/status", authGuard, authorize("doctor"), appointmentController.updateAppointmentStatus);

module.exports = router;
