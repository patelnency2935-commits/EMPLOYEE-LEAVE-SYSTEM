const express = require("express");
const router = express.Router();
const holidayController = require("../controllers/holidayController");

router.get("/", holidayController.getHolidays);
router.post("/", holidayController.addHoliday);
router.post("/range", holidayController.addHolidayRange);
router.put("/:id", holidayController.updateHoliday);
router.delete("/:id", holidayController.deleteHoliday);

module.exports = router;
