const express = require("express");
const router = express.Router();
const Employee = require("../models/Employee");
const Leave = require("../models/Leave");
const auditLogController = require("../controllers/auditLogController");
const LeaveBalance = require("../models/LeaveBalance");
const { authMiddleware, adminMiddleware } = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});
const upload = multer({ storage });

// =====================================
// APPLY LEAVE
// =====================================
router.post("/", authMiddleware, upload.single("document"), async (req, res) => {
  try {
    const { employee, type, startDate, endDate, reason } = req.body;

    if (!employee || !type || !startDate || !endDate || !reason) {
      return res.status(400).json({ message: "All fields are required" });
    }

    let documentUrl = "";
    if (req.file) {
      documentUrl = `/uploads/${req.file.filename}`;
    }

    const newLeave = new Leave({
      employee,
      type,
      startDate,
      endDate,
      reason,
      status: "pending",
      documentUrl
    });

    const savedLeave = await newLeave.save();

    res.json({ message: "Leave Applied Successfully", leave: savedLeave });

  } catch (error) {
    console.log("APPLY LEAVE ERROR:", error);
    res.status(500).json({ message: error.message });
  }
});


// ADMIN STATS  ← was missing, causing 404
// =====================================
router.get("/admin-stats", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    const pendingLeaves  = await Leave.countDocuments({ status: "pending" });

    // employees currently on leave today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const onLeaveToday = await Leave.countDocuments({
      status: "approved",
      startDate: { $lte: tomorrow },
      endDate:   { $gte: today }
    });

    res.json({ totalEmployees, pendingLeaves, onLeaveToday });

  } catch (error) {
    console.log("ADMIN STATS ERROR:", error);
    res.status(500).json({ message: error.message });
  }
});


// =====================================
// GET ALL LEAVES (ADMIN PANEL)
// =====================================
router.get("/", async (req, res) => {
  try {
    const leaves = await Leave.find()
      .populate("employee", "name email department")
      .sort({ createdAt: -1 });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// =====================================
// GET LEAVE HISTORY
// =====================================
router.get("/history", async (req, res) => {
  try {
    const leaves = await Leave.find()
      .populate("employee", "name email department")
      .sort({ createdAt: -1 });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// =====================================
// EMPLOYEE DASHBOARD STATS
// =====================================
router.get("/employee-stats/:id", async (req, res) => {
  try {
    const employeeId = req.params.id;

    const totalLeaves    = await Leave.countDocuments({ employee: employeeId });
    const pendingLeaves  = await Leave.countDocuments({ employee: employeeId, status: "pending" });
    const approvedLeaves = await Leave.countDocuments({ employee: employeeId, status: "approved" });
    const rejectedLeaves = await Leave.countDocuments({ employee: employeeId, status: "rejected" });

    res.json({ totalLeaves, pendingLeaves, approvedLeaves, rejectedLeaves });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// =====================================
// GET LEAVE BALANCE (EMPLOYEE)
// =====================================
router.get("/balance/:id", async (req, res) => {
  try {
    const employeeId = req.params.id;
    const balance = await LeaveBalance.findOne({ employeeId });
    res.json(balance || { balances: [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// =====================================
// GET EMPLOYEE LEAVES
// =====================================
router.get("/employee/:id", async (req, res) => {
  try {
    const leaves = await Leave.find({ employee: req.params.id })
      .sort({ createdAt: -1 });
    res.json(leaves);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


const { sendLeaveStatusEmail } = require("../utils/emailService");

// =====================================
// UPDATE LEAVE STATUS + BALANCE DEDUCTION (ADMIN)
// =====================================
router.put("/:id", async (req, res) => {
  try {
    const { status, managerComment } = req.body;
    console.log(`[BACKEND] Status Update Request: ID=${req.params.id}, NewStatus=${status}`);

    // 1. Update the leave status using findByIdAndUpdate (prevents full validation block)
    const updatePayload = { status };
    if (managerComment !== undefined) updatePayload.managerComment = managerComment;

    const leave = await Leave.findByIdAndUpdate(
      req.params.id, 
      updatePayload, 
      { returnDocument: 'after' }
    ).populate("employee");

    if (!leave) {
      return res.status(404).json({ message: "Leave record not found." });
    }

    // 2. SMART LOGIC: If Approved, deduct from LeaveBalance
    if (status === "approved" && leave.employee) {
      try {
        const start = new Date(leave.startDate);
        const end = new Date(leave.endDate);
        const daysToDeduct = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

        const balanceDoc = await LeaveBalance.findOne({ employeeId: leave.employee._id });
        if (balanceDoc) {
          const balanceItem = balanceDoc.balances.find(b => 
            b.leaveType.toLowerCase() === leave.type.toLowerCase()
          );

          if (balanceItem) {
            balanceItem.used += daysToDeduct;
            
            // Increment the new global approvedLeaves tracker
            if (balanceDoc.approvedLeaves !== undefined) {
              balanceDoc.approvedLeaves += daysToDeduct;
            } else {
              balanceDoc.approvedLeaves = daysToDeduct;
            }
            
            await balanceDoc.save();
            console.log(`[BACKEND] Deducted ${daysToDeduct} days from ${leave.type} balance for ${leave.employee.name}`);
          }
        }
      } catch (balErr) {
        console.error("[BACKEND] Balance Update Error (Non-Critical):", balErr.message);
      }
    }

    // 3. Email Notification (Nodemailer)
    if ((status === "approved" || status === "rejected") && leave.employee?.email) {
      // Async call - don't await if we don't want to block the response, 
      // but usually it's better to ensure it works or at least log it.
      sendLeaveStatusEmail(
        leave.employee.email,
        leave.employee.name,
        status,
        leave.type,
        leave.startDate,
        leave.endDate,
        managerComment || ""
      );
    }

    // 3.5. In-App Notification
    const Notification = require("../models/Notification");
    try {
      if (status === "approved" || status === "rejected") {
        await Notification.create({
          employee: leave.employee._id,
          title: `Leave ${status.charAt(0).toUpperCase() + status.slice(1)}`,
          message: `Your leave request for ${leave.type} from ${new Date(leave.startDate).toLocaleDateString()} to ${new Date(leave.endDate).toLocaleDateString()} has been ${status}.`,
          type: "leave",
        });
      }
    } catch (notifErr) {
      console.error("[BACKEND] Notification Error:", notifErr.message);
    }

    // 4. Audit Log
    try {
      const empName = leave.employee?.name || "Unknown Staff";
      await auditLogController.createLog(
        status === "approved" ? "Approve Leave" : "Reject Leave",
        "Admin",
        `${status.charAt(0).toUpperCase() + status.slice(1)} ${leave.type} for ${empName}.`
      );
    } catch (auditErr) {
      console.error("[BACKEND] Audit Error:", auditErr.message);
    }

    res.json({ message: `Leave ${status} successfully`, leave });

  } catch (error) {
    console.error("SYSTEM ERROR DURING UPDATE:", error);
    res.status(500).json({ message: "Error: " + error.message });
  }
});


// =====================================
// DELETE LEAVE (ADMIN)
// =====================================
router.delete("/:id", async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id).populate("employee");
    if (leave) {
      await auditLogController.createLog(
        "Delete Leave Request",
        "Admin",
        `Deleted leave request of ${leave.employee?.name || "Employee"} from ${new Date(leave.startDate).toLocaleDateString()}`
      );
    }
    await Leave.findByIdAndDelete(req.params.id);
    res.json({ message: "Leave deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;