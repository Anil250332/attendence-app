const leaveService = require('../services/leave.service');

async function list(req, res, next) {
  try {
    const filters = { ...req.query };
    const userRole = req.user.role;
    const isManager = userRole === 'Manager' || (req.user.isEmployee && filters.managerId);

    // If it's a personal request, only show the user's own leaves
    if (req.query.personal === 'true') {
      filters.employeeId = req.user.id;
      delete filters.managerId;
    } else if (isManager) {
      // Use managerId from query if provided, otherwise use logged-in user's ID
      if (!filters.managerId) {
        filters.managerId = req.user.id;
      }

      // If managerStatus is 'All' or not specified for a listing call, remove the filter
      if (filters.managerStatus === 'All') {
        delete filters.managerStatus;
      }
      // Don't auto-default to 'Pending' — let the frontend control which tab is shown
    } else if (userRole === 'Super Admin' || userRole === 'Admin') {
      // Admins focus on leaves ALREADY approved by manager (but can see all)
      if (req.query.needsAdminApproval === 'true') {
        filters.managerStatus = 'Approved';
        filters.adminStatus = 'Pending';
      }
      // If managerStatus is 'All', remove it so we get everything
      if (filters.managerStatus === 'All') {
        delete filters.managerStatus;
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
    const payload = { ...req.body };
    // Ensure employeeId is set from the authenticated user
    if (!payload.employeeId) {
      payload.employeeId = req.user.id;
    }
    
    const data = await leaveService.createLeave(payload);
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
    const data = await leaveService.updateStatus(
      req.params.id, 
      req.body, 
      req.user.id, 
      req.user.role,
      req.user.isEmployee
    );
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
