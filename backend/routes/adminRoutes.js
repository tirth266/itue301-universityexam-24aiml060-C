const express = require("express");
const router = express.Router();
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const adminController = require("../controllers/adminController");

router.get("/stats", authGuard, authorize("admin"), adminController.getStats);
router.get("/users", authGuard, authorize("admin"), adminController.getAllUsers);
router.get("/doctors", authGuard, authorize("admin"), adminController.getAllDoctors);
router.get("/appointments", authGuard, authorize("admin"), adminController.getAllAppointments);

module.exports = router;
