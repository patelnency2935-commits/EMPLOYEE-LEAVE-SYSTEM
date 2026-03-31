require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const nodemailer = require("nodemailer");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));


// ===============================
// MongoDB Connection
// ===============================
const mongoURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/employeeDB";
mongoose.connect(mongoURI)
  .then(() => console.log("MongoDB Connected ✅"))
  .catch((err) => console.log("MongoDB Error:", err));


// ===============================
// Routes
// ===============================
const authRoutes = require("./routes/authRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const leaveTypeRoutes = require("./routes/leaveTypeRoutes");
const holidayRoutes = require("./routes/holidayRoutes");
const auditLogRoutes = require("./routes/auditLogRoutes");
const reportRoutes = require("./routes/reportRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const compOffRoutes = require("./routes/compOffRoutes");
app.use("/api/auth", authRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/leave-types", leaveTypeRoutes);
app.use("/api/holidays", holidayRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/compoffs", compOffRoutes);

// ===============================
// Email Notification System
// ===============================
let emailLogs = [];

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "yourgmail@gmail.com",
    pass: "yourapppassword"
  }
});


// ===============================
// Send Email API
// ===============================
app.post("/api/send-email", async (req, res) => {

  const {
    to,
    subject,
    message,
    employee_name,
    leave_type,
    start_date,
    status
  } = req.body;

  let emailText = message
    .replace("{{employee_name}}", employee_name)
    .replace("{{leave_type}}", leave_type)
    .replace("{{start_date}}", start_date)
    .replace("{{status}}", status);

  const mailOptions = {
    from: "yourgmail@gmail.com",
    to: to,
    subject: subject,
    text: emailText
  };

  try {

    await transporter.sendMail(mailOptions);

    emailLogs.push({
      to,
      subject,
      status: "Sent",
      date: new Date()
    });

    res.json({
      success: true,
      message: "Email Sent Successfully"
    });

  } catch (err) {

    emailLogs.push({
      to,
      subject,
      status: "Failed",
      date: new Date()
    });

    res.json({
      success: false,
      message: "Email Failed"
    });

  }
});


// ===============================
// Email Logs API
// ===============================
app.get("/api/email-logs", (req, res) => {
  res.json(emailLogs);
});


// ===============================
// Server Start
// ===============================
app.listen(5000, () => {
  console.log("Server running on port 5000 🚀");
});
// Trigger nodemon restart 2