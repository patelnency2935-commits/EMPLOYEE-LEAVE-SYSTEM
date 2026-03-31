const express = require("express");
const router = express.Router();
const CompOff = require("../models/CompOff");
const Holiday = require("../models/Holiday");
const LeaveBalance = require("../models/LeaveBalance");
const { authMiddleware, adminMiddleware } = require("../middleware/authMiddleware");

// Employee applies for Comp-Off
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { employee, workedDate, reason } = req.body;

    if (!employee || !workedDate || !reason) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const wDate = new Date(workedDate);
    const today = new Date();

    // Remove time portion for correct date comparison
    today.setHours(0,0,0,0);
    const checkDate = new Date(wDate);
    checkDate.setHours(0,0,0,0);

    if (checkDate >= today) {
      return res.status(400).json({ message: "Worked date must be a past date." });
    }

    // Check if it's a weekend
    const dayOfWeek = wDate.getDay();
    const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

    // Check if it's a holiday
    const wDateEnd = new Date(checkDate);
    wDateEnd.setHours(23,59,59,999);
    
    let isHoliday = false;
    const holiday = await Holiday.findOne({
      date: { $gte: checkDate, $lte: wDateEnd }
    });
    if (holiday) isHoliday = true;

    if (!isWeekend && !isHoliday) {
      return res.status(400).json({ message: "Worked date must be a weekend or a public holiday." });
    }

    const newCompOff = new CompOff({
      employee,
      workedDate,
      reason,
      status: "pending"
    });

    const savedCompOff = await newCompOff.save();
    res.json({ message: "Comp-Off Request Submitted Successfully", compOff: savedCompOff });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin gets all comp-offs
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const requests = await CompOff.find().populate("employee", "name email department").sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Employee gets their comp-offs
router.get("/employee/:id", authMiddleware, async (req, res) => {
  try {
    const requests = await CompOff.find({ employee: req.params.id }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Admin approves/rejects
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, managerComment } = req.body;
    const compOff = await CompOff.findById(req.params.id).populate("employee");
    if (!compOff) {
      return res.status(404).json({ message: "Not found" });
    }

    compOff.status = status;
    if (managerComment) compOff.managerComment = managerComment;

    if (status === "approved" && compOff.employee) {
       compOff.expiryDate = new Date(compOff.workedDate);
       compOff.expiryDate.setDate(compOff.expiryDate.getDate() + 30);
       
       // Update LeaveBalance (Add +1 to Total Balance / Comp-Off type)
       const year = new Date().getFullYear();
       let balanceDoc = await LeaveBalance.findOne({ employeeId: compOff.employee._id, year });
       if (!balanceDoc) {
          balanceDoc = new LeaveBalance({ employeeId: compOff.employee._id, year, balances: [] });
       }
       let balanceItem = balanceDoc.balances.find(b => b.leaveType.toLowerCase() === "comp-off");
       if (balanceItem) {
          balanceItem.total += 1;
       } else {
          balanceDoc.balances.push({ leaveType: "Comp-Off", total: 1, used: 0, purpose: "Earned from weekend/holiday work" });
       }
       await balanceDoc.save();
    }

    await compOff.save();
    res.json({ message: `Comp-Off Request ${status} successfully`, compOff });
  } catch(error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
