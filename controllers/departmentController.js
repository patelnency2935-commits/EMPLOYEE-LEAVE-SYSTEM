const Department = require("../models/Department");
const auditLogController = require("./auditLogController");

exports.getDepartments = async (req, res) => {
  try {
    const departments = await Department.aggregate([
      {
        $lookup: {
          from: "employees",
          localField: "name",
          foreignField: "department",
          as: "employees"
        }
      },
      {
        $addFields: {
          employeeCount: { $size: "$employees" }
        }
      },
      {
        $project: {
          employees: 0
        }
      },
      { $sort: { createdAt: -1 } }
    ]);
    res.status(200).json(departments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addDepartment = async (req, res) => {
  try {
    const department = new Department(req.body);
    await department.save();

    await auditLogController.createLog(
        "Create Department",
        "Admin",
        `Created new department: ${department.name}`
    );

    res.status(201).json(department);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    await auditLogController.createLog(
        "Update Department",
        "Admin",
        `Updated details for department: ${department.name}`
    );

    res.status(200).json(department);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    const dept = await Department.findById(req.params.id);
    if (dept) {
        await auditLogController.createLog(
            "Delete Department",
            "Admin",
            `Removed department: ${dept.name}`
        );
    }
    await Department.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
