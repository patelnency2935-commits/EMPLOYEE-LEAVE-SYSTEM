const mongoose = require("mongoose");

const leaveTypeSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  defaultQuota: { type: Number, required: true },
  purpose: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("LeaveType", leaveTypeSchema);
