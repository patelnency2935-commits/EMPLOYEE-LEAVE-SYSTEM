const express = require("express");
const router = express.Router();
const Employee = require("../models/Employee");
const Leave = require("../models/Leave");

// Dashboard Stats
router.get("/", async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    const pendingLeaves = await Leave.countDocuments({ status: "Pending" });

    const today = new Date();
    const todayAbsentees = await Leave.countDocuments({
      status: "Approved",
      startDate: { $lte: today },
      endDate: { $gte: today }
    });

    // ✅ NEW — Recent Activity
    const recentActivity = await Leave.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("employeeId", "name");

    res.json({
      totalEmployees,
      pendingLeaves,
      todayAbsentees,
      recentActivity
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;