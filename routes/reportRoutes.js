const express = require("express");
const router = express.Router();
const reportController = require("../controllers/reportController");

router.get("/stats", reportController.getLeaveStats);

module.exports = router;
