const Leave = require("../models/Leave");
const Employee = require("../models/Employee");

exports.getLeaveStats = async (req, res) => {
  try {
    const departmentStats = await Leave.aggregate([
      {
        $lookup: {
          from: "employees",
          localField: "employee",
          foreignField: "_id",
          as: "employeeData"
        }
      },
      { $unwind: "$employeeData" },
      {
        $group: {
          _id: "$employeeData.department",
          count: { $sum: 1 }
        }
      }
    ]);

    const monthlyStats = await Leave.aggregate([
      {
        $group: {
          _id: { $month: "$startDate" },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id": 1 } }
    ]);

    res.status(200).json({ departmentStats, monthlyStats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
