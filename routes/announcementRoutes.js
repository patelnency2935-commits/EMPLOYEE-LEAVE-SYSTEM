const express = require("express");
const router = express.Router();
const Announcement = require("../models/Announcement");
const Notification = require("../models/Notification");
const Employee = require("../models/Employee");

// Create Announcement
router.post("/", async (req, res) => {
  try {
    const { title, message } = req.body;
    const newAnnouncement = new Announcement({ title, message });
    await newAnnouncement.save();

    // Notify ALL employees
    const employees = await Employee.find();
    const notifications = employees.map((emp) => ({
      employee: emp._id,
      title: `New Announcement: ${title}`,
      message: message,
      type: "announcement",
    }));

    await Notification.insertMany(notifications);

    res.json({ message: "Announcement Created Successfully", announcement: newAnnouncement });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get ALL Announcements
router.get("/", async (req, res) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
