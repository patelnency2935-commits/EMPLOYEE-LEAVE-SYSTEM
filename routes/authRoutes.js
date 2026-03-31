const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const fs = require('fs');
const bcrypt = require("bcryptjs");
const Employee = require("../models/Employee");
const LeaveBalance = require("../models/LeaveBalance");
const LeaveType = require("../models/LeaveType");

const logError = (error) => {
  fs.appendFileSync('error.log', new Date().toISOString() + ': ' + error.stack + '\n');
};

// @route   POST /api/auth/register
// @desc    Register a new user
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user already exists
    let employee = await Employee.findOne({ email: email.toLowerCase() });
    if (employee) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create new employee
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    employee = new Employee({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || "Employee",
    });

    await employee.save();

    // Initialize leave balance
    let balances = [];
    try {
        const activeTypes = await LeaveType.find();
        if (activeTypes.length > 0) {
            balances = activeTypes.map(type => ({
              leaveType: type.name,
              total: type.name.toLowerCase().includes("unlimited") ? 999 : type.defaultQuota,
              used: 0,
            }));
        } else {
            // Default balances if no LeaveTypes found
            balances = [
                { leaveType: "Casual Leave", total: 10, used: 0 },
                { leaveType: "Sick Leave", total: 10, used: 0 },
                { leaveType: "Annual Leave", total: 20, used: 0 }
            ];
        }
    } catch (balErr) {
        logError(balErr);
        // Default balances if LeaveType find fails
        balances = [
            { leaveType: "Casual Leave", total: 10, used: 0 },
            { leaveType: "Sick Leave", total: 10, used: 0 },
            { leaveType: "Annual Leave", total: 20, used: 0 }
        ];
    }

    await new LeaveBalance({
      employeeId: employee._id,
      balances: balances
    }).save();

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        _id: employee._id,
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
      },
    });
  } catch (error) {
    logError(error);
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Login user & get token
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const employee = await Employee.findOne({ email: email.toLowerCase() });
    if (!employee) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Create JWT
    const token = jwt.sign(
      { id: employee._id, role: employee.role },
      process.env.JWT_SECRET || "supersecretkey123",
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      token,
      user: {
        _id: employee._id,
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
      },
    });
  } catch (error) {
    logError(error);
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
