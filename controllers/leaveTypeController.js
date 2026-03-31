const LeaveType = require("../models/LeaveType");
const auditLogController = require("./auditLogController");

exports.getLeaveTypes = async (req, res) => {
  try {
    const leaveTypes = await LeaveType.find();
    res.status(200).json(leaveTypes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addLeaveType = async (req, res) => {
  try {
    const leaveType = new LeaveType(req.body);
    await leaveType.save();

    await auditLogController.createLog(
        "Define Leave Policy",
        "Admin",
        `Created new leave type: ${leaveType.name} with ${leaveType.defaultQuota} days quota.`
    );

    res.status(201).json(leaveType);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateLeaveType = async (req, res) => {
  try {
    const leaveType = await LeaveType.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    await auditLogController.createLog(
        "Update Leave Policy",
        "Admin",
        `Updated quota/details for: ${leaveType.name}. New Quota: ${leaveType.defaultQuota} days.`
    );

    res.status(200).json(leaveType);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.deleteLeaveType = async (req, res) => {
  try {
    const type = await LeaveType.findById(req.params.id);
    if (type) {
        await auditLogController.createLog(
            "Delete Leave Policy",
            "Admin",
            `Removed leave type: ${type.name}`
        );
    }
    await LeaveType.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
