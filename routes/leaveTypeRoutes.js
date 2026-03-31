const express = require("express");
const router = express.Router();
const leaveTypeController = require("../controllers/leaveTypeController");

router.get("/", leaveTypeController.getLeaveTypes);
router.post("/", leaveTypeController.addLeaveType);
router.put("/:id", leaveTypeController.updateLeaveType);
router.delete("/:id", leaveTypeController.deleteLeaveType);

module.exports = router;
