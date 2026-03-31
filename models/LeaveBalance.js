const mongoose = require("mongoose");

const leaveBalanceSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Employee",
    required: true,
  },
  year: {
    type: Number,
    default: new Date().getFullYear(),
  },
  totalAllotted: {
    type: Number,
    default: 20,
  },
  approvedLeaves: {
    type: Number,
    default: 0,
  },
  // Dynamic balances array to support any leave types defined in the system
  balances: [{
    leaveType: String,
    total: { type: Number, default: 0 },
    used: { type: Number, default: 0 },
    purpose: String
  }]
}, { timestamps: true });

// Virtual for remainingLeaves
leaveBalanceSchema.virtual('remainingLeaves').get(function() {
  return this.totalAllotted - this.approvedLeaves;
});

// Settings to ensure virtuals are returned when converting to JSON
leaveBalanceSchema.set('toJSON', { virtuals: true });
leaveBalanceSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model("LeaveBalance", leaveBalanceSchema);