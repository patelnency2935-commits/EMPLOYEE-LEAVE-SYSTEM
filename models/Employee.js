const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String },
  password: { type: String, required: true },
  department: { type: String, default: "General" },
  role: { type: String, default: "Employee" },
  status: {
    type: String,
    default: "Active",
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Employee", employeeSchema);