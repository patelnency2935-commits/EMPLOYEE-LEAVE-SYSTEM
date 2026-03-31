const express = require("express");
const router = express.Router();
const { sendOTPEmail } = require("../utils/emailService");

// Temporary store for OTP (in real app, use Redis or a DB table)
let adminOTP = {
    code: null,
    expires: null
};

// ============================================
// ADMIN LOGIN (Step 1: Check Credentials)
// ============================================
router.post("/login", async (req, res) => {
    try {
        console.log("[ADMIN LOGIN REQUEST]:", req.body);
        const { email, password } = req.body;

        // Hardcoded admin (User requested: admin@gmail.com / admin123)
        if (email === "admin@gmail.com" && password === "admin123") {
            // Generate 6-digit OTP
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            console.log("Your OTP is:", otpCode);
            
            // Set expiry (10 mins)
            adminOTP = {
                code: otpCode,
                expires: Date.now() + 10 * 60 * 1000
            };

            // Send Email (optional/simulation)
            try {
                await sendOTPEmail(email, otpCode);
            } catch (e) {
                console.log("[EMAIL ERROR]:", e.message);
            }

            return res.json({ 
                success: true, 
                otpRequired: true, 
                otp: otpCode, // For testing, as requested
                message: "OTP generated successfully" 
            });
        } else {
            console.log("[LOGIN FAILED]: Invalid Credentials");
            return res.status(401).json({ success: false, message: "Invalid Admin Credentials" });
        }
    } catch (error) {
        console.error("[SERVER ERROR]:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============================================
// ADMIN VERIFY OTP (Step 2: Check OTP)
// ============================================
router.post("/verify-otp", async (req, res) => {
    try {
        const { otp } = req.body;

        if (!adminOTP.code) {
            return res.status(400).json({ success: false, message: "No OTP requested" });
        }

        if (Date.now() > adminOTP.expires) {
            return res.status(400).json({ success: false, message: "OTP Expired" });
        }

        if (otp === adminOTP.code) {
            // Clear OTP after successful use
            adminOTP = { code: null, expires: null };
            return res.json({ success: true, message: "Verification Successful" });
        } else {
            return res.status(401).json({ success: false, message: "Invalid OTP" });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============================================
// RESEND OTP
// ============================================
router.post("/resend-otp", async (req, res) => {
    try {
        const { email } = req.body;
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        
        adminOTP = {
            code: otpCode,
            expires: Date.now() + 10 * 60 * 1000
        };

        await sendOTPEmail(email, otpCode);
        res.json({ success: true, message: "New OTP sent" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
