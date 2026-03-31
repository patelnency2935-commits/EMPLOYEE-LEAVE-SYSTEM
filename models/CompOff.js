const mongoose = require("mongoose");

const compOffSchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true
  },
  workedDate: {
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
  expiryDate: {
    type: Date,
    // Optional: will be set upon approval
  }
}, { timestamps: true });

module.exports = mongoose.model("CompOff", compOffSchema);
