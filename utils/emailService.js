const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send Leave Status Notification
 * @param {string} to - Employee Email
 * @param {string} employeeName - Employee Name
 * @param {string} status - Leave Status (approved/rejected)
 * @param {string} leaveType - Type of leave
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @param {string} managerComment - Optional comment from manager
 */
const sendLeaveStatusEmail = async (to, employeeName, status, leaveType, startDate, endDate, managerComment) => {
  try {
    const isApproved = status === "approved";
    const subject = `Leave Request ${isApproved ? "Approved" : "Rejected"} - ELMS`;

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: ${isApproved ? "#10b981" : "#ef4444"}; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Leave Request ${status.toUpperCase()}</h1>
        </div>
        <div style="padding: 30px; color: #1e293b; line-height: 1.6;">
          <p>Hi <strong>${employeeName}</strong>,</p>
          <p>Your leave request has been <strong>${status}</strong> by the administrator.</p>
          
          <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; font-size: 14px; color: #64748b; text-transform: uppercase; font-weight: bold; letter-spacing: 1px;">Request Details</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 10px 0;" />
            <p><strong>Type:</strong> ${leaveType}</p>
            <p><strong>Duration:</strong> ${new Date(startDate).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}</p>
            ${managerComment ? `<p><strong>Manager Comment:</strong> ${managerComment}</p>` : ""}
          </div>

          <p>If you have any questions, please contact the HR department.</p>
          <br />
          <p>Regards,<br /><strong>ELMS Administration</strong></p>
        </div>
        <div style="background-color: #f1f5f9; padding: 15px; text-align: center; font-size: 12px; color: #94a3b8;">
          This is an automated message from the Employee Leave Management System.
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"ELMS Admin" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      html: htmlContent,
    });

    console.log(`[EMAIL SERVICE] Notification sent to ${to} for ${status} status.`);
    return { success: true };
  } catch (error) {
    console.error("[EMAIL SERVICE] Error sending email:", error.message);
    return { success: false, error: error.message };
  }
};

const sendOTPEmail = async (to, otp) => {
  try {
    const subject = `Admin Login OTP - ELMS`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #0f172a; color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Login Verification</h1>
        </div>
        <div style="padding: 30px; color: #1e293b; line-height: 1.6; text-align: center;">
          <p>Hi Administrator,</p>
          <p>Please use the following 6-digit One-Time Password (OTP) to complete your login process. This code is valid for 10 minutes.</p>
          
          <div style="background-color: #f8fafc; padding: 20px; border-radius: 16px; margin: 30px 0; display: inline-block;">
            <p style="margin: 0; font-size: 32px; color: #3b82f6; font-weight: 900; letter-spacing: 12px; font-family: 'Courier New', monospace;">${otp}</p>
          </div>

          <p>If you did not request this code, please secure your account immediately.</p>
          <br />
          <p>Regards,<br /><strong>ELMS Support</strong></p>
        </div>
        <div style="background-color: #f1f5f9; padding: 15px; text-align: center; font-size: 12px; color: #94a3b8;">
          This is an automated message from the Employee Leave Management System.
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"ELMS Security" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: subject,
      html: htmlContent,
    });

    console.log(`[EMAIL SERVICE] OTP sent to ${to}.`);
    return { success: true };
  } catch (error) {
    console.error("[EMAIL SERVICE] Error sending OTP:", error.message);
    return { success: false, error: error.message };
  }
};

module.exports = { sendLeaveStatusEmail, sendOTPEmail };
