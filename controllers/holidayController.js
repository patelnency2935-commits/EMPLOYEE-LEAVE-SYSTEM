const Holiday = require("../models/Holiday");
const auditLogController = require("./auditLogController");

exports.getHolidays = async (req, res) => {
  try {
    const holidays = await Holiday.find().sort({ date: 1 });
    res.status(200).json(holidays);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addHoliday = async (req, res) => {
  try {
    const holiday = new Holiday(req.body);
    await holiday.save();

    await auditLogController.createLog(
        "Define Holiday",
        "Admin",
        `Created new holiday: ${holiday.occasion} on ${new Date(holiday.date).toDateString()}`
    );

    res.status(201).json(holiday);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.addHolidayRange = async (req, res) => {
  try {
    const { occasion, startDate, endDate } = req.body;
    // ensure UTC-like parsing or local parsing consistent
    // if client sends YYYY-MM-DD, parse it carefully
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return res.status(400).json({ error: "End date cannot be before start date" });
    }

    const holidaysAdded = [];
    let loop = new Date(start);

    while (loop <= end) {
      // Create a clean date representation (YYYY-MM-DD or equivalent) to avoid time issues
      const dateStr = [loop.getFullYear(), String(loop.getMonth() + 1).padStart(2, '0'), String(loop.getDate()).padStart(2, '0')].join('-');
      // Check if duplicate
      const existing = await Holiday.findOne({ 
        $expr: {
           $and: [
             { $eq: [{ $year: "$date" }, loop.getFullYear()] },
             { $eq: [{ $month: "$date" }, loop.getMonth() + 1] },
             { $eq: [{ $dayOfMonth: "$date" }, loop.getDate()] }
           ]
        }
      });
      // Fallback check if $expr matching fails
      const existingSimple = await Holiday.findOne({ date: dateStr });
      
      if (!existing && !existingSimple) {
        const h = new Holiday({ occasion, date: dateStr });
        await h.save();
        holidaysAdded.push(h);
      }
      
      loop.setDate(loop.getDate() + 1);
    }

    await auditLogController.createLog(
        "Define Holiday Range",
        "Admin",
        `Created holidays from ${start.toDateString()} to ${end.toDateString()} for ${occasion}`
    );

    res.status(201).json({ message: "Holidays added", count: holidaysAdded.length, holidays: holidaysAdded });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};


exports.updateHoliday = async (req, res) => {
    try {
      const holiday = await Holiday.findByIdAndUpdate(req.params.id, req.body, { new: true });
      
      await auditLogController.createLog(
          "Update Holiday",
          "Admin",
          `Renamed/Rescheduled holiday to: ${holiday.occasion} on ${new Date(holiday.date).toDateString()}`
      );
  
      res.status(200).json(holiday);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
};

exports.deleteHoliday = async (req, res) => {
  try {
    const holiday = await Holiday.findById(req.params.id);
    if (holiday) {
        await auditLogController.createLog(
            "Delete Holiday",
            "Admin",
            `Removed holiday record for: ${holiday.occasion}`
        );
    }
    await Holiday.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
