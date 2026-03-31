const AuditLog = require("../models/AuditLog");

exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(100);
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createLog = async (action, performedBy, details) => {
  try {
    const log = new AuditLog({ action, performedBy, details });
    await log.save();
  } catch (error) {
    console.error("Audit log error:", error);
  }
};
