const express = require("express");
const router = express.Router();
const Employee = require("../models/Employee");
const LeaveBalance = require("../models/LeaveBalance");
const auditLogController = require("../controllers/auditLogController");

// GET all employees
router.get("/", async (req, res) => {
  try {
    const employees = await Employee.find();
    res.json(employees);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST create employee (admin)
router.post("/", async (req, res) => {
  try {
    const { name, email, department, role } = req.body;
    
    const employee = new Employee({ name, email, department, role });
    await employee.save();

    // Fetch all active leave types to initialize balance
    const LeaveType = require("../models/LeaveType");
    const activeTypes = await LeaveType.find();

    const balances = activeTypes.map(type => ({
      leaveType: type.name,
      total: type.name.toLowerCase().includes("unlimited") ? 999 : type.defaultQuota,
      used: 0,
      purpose: type.purpose
    }));

    // Create Leave Balance
    const balance = new LeaveBalance({
      employeeId: employee._id,
      balances: balances
    });
    await balance.save();
    
    // Audit Log
    await auditLogController.createLog(
      "Add Employee",
      "Admin",
      `Added new employee: ${employee.name} and initialized ${balances.length} leave types.`
    );

    res.json(employee);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT update employee
router.put("/:id", async (req, res) => {
  try {
    const updated = await Employee.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' });
    
    // Audit Log
    await auditLogController.createLog(
      "Update Employee",
      "Admin",
      `Updated details for employee: ${updated.name}`
    );

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE employee
router.delete("/:id", async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: "Employee not found" });

    // 1. Log the audit event
    await auditLogController.createLog(
      "Delete Employee",
      "Admin",
      `Removed employee: ${employee.name} (UID: ${employee._id}). All associated leave records and balances were also purged.`
    );

    // 2. Cascade Delete: Remove Leave History
    const Leave = require("../models/Leave");
    await Leave.deleteMany({ employee: req.params.id });

    // 3. Cascade Delete: Remove Leave Balances
    const LeaveBalance = require("../models/LeaveBalance");
    await LeaveBalance.deleteOne({ employeeId: req.params.id });

    // 4. Finally, remove the employee
    await Employee.findByIdAndDelete(req.params.id);

    res.json({ message: "Employee and all related records deleted successfully" });
  } catch (err) {
    console.error("DELETE EMPLOYEE ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;