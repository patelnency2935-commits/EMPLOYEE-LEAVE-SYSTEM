const express = require("express");
const router = express.Router();
const Leave = require("../models/Leave");

// GET Dashboard Stats
router.get("/", async (req, res) => {
  try {

    // Total Leaves
    const totalLeaves = await Leave.countDocuments();

    // Status Counts
    const approvedLeaves = await Leave.countDocuments({ status: "Approved" });
    const pendingLeaves = await Leave.countDocuments({ status: "Pending" });
    const rejectedLeaves = await Leave.countDocuments({ status: "Rejected" });

    // Today's Absentees
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayAbsentees = await Leave.countDocuments({
      from: { $lte: today },
      to: { $gte: today },
      status: "Approved",
    });

    // Recent Leave Activity
    const recentActivity = await Leave.find()
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      totalEmployees: 0,
      totalLeaves,
      approvedLeaves,
      pendingLeaves,
      rejectedLeaves,
      todayAbsentees,
      recentActivity,
    });

  } catch (error) {
    console.log("DASHBOARD ERROR:", error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;