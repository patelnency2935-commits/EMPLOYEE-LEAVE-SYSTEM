const express = require("express");
const router = express.Router();
const Notification = require("../models/Notification");

// Get notifications for a specific employee
router.get("/employee/:id", async (req, res) => {
  try {
    const notifications = await Notification.find({ employee: req.params.id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark a single notification as read
router.put("/:id/read", async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Mark ALL notifications for an employee as read
router.put("/employee/:id/read-all", async (req, res) => {
  try {
    await Notification.updateMany({ employee: req.params.id }, { isRead: true });
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
