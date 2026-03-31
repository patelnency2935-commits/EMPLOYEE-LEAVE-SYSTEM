const mongoose = require("mongoose");

const leaveSchema = new mongoose.Schema({

  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true
  },

  type: {
    type: String,
    required: true
  },

  startDate: {
    type: Date,
    required: true
  },

  endDate: {
    type: Date,
    required: true
  },

  reason: {
    type: String,
    required: true
  },

  status: {
    type: String,
    default: "pending",
    enum: ["pending", "approved", "rejected"]
  },

  managerComment: {
    type: String,
    default: ""
  },

  documentUrl: {
    type: String,
    default: ""
  }

}, { timestamps: true });

module.exports = mongoose.model("Leave", leaveSchema);
