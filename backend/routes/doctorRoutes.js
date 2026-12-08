const express = require("express");
const router = express.Router();
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const doctorController = require("../controllers/doctorController");

router.get("/", doctorController.getDoctors);
router.patch("/:id", authGuard, authorize("doctor"), doctorController.toggleAvailability);

module.exports = router;
