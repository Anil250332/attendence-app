const leaveService = require('../services/leave.service');

async function list(req, res, next) {
  try {
    const filters = { ...req.query };

    // If it's a personal request, only show the user's own leaves
    if (req.query.personal === 'true') {
      filters.employeeId = req.user.id;
      delete filters.managerId;
    } else if (req.user.role === 'Manager') {
      filters.managerId = req.user.id;

      // If managerStatus is 'All', don't filter by status
      if (filters.managerStatus === 'All') {
        delete filters.managerStatus;
      } else if (!filters.employeeId && !filters.managerStatus) {
        // Default to Pending only if no specific status or employee is requested
        filters.managerStatus = 'Pending';
      }
    } else if (req.user.role === 'Super Admin') {
      // Admins focus on leaves ALREADY approved by manager (but can see all)
      if (req.query.needsAdminApproval === 'true') {
        filters.managerStatus = 'Approved';
        filters.adminStatus = 'Pending';
      }
    }

    const result = await leaveService.listLeaves(filters);
    res.json({
      success: true,
      message: "Leave requests fetched successfully",
      ...result
    });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const data = await leaveService.createLeave(req.body);
    res.status(201).json({
      success: true,
      message: "Leave request created successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function updateStatus(req, res, next) {
  try {
    const data = await leaveService.updateStatus(req.params.id, req.body, req.user.id, req.user.role);
    res.json({
      success: true,
      message: "Leave status updated successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function summary(req, res, next) {
  try {
    const data = await leaveService.monthlySummary(req.query);
    res.json({
      success: true,
      message: "Leave summary fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  create,
  list,
  summary,
  updateStatus
};
