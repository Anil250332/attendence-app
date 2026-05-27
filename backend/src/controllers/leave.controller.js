const leaveService = require('../services/leave.service');

async function list(req, res, next) {
  try {
    const filters = { ...req.query };
    const userRole = req.user.role;
    const isManager = req.user.isEmployee && userRole?.toLowerCase() === 'manager';

    if (req.user.isEmployee) {
      if (isManager && filters.personal !== 'true') {
        // Manager viewing subordinates' leaves
        filters.managerId = req.user.id;
        delete filters.employeeId;
      } else {
        // Regular employee or manager viewing their own leaves
        filters.employeeId = req.user.id;
        delete filters.managerId;
      }

      // If managerStatus is 'All', remove the filter
      if (filters.managerStatus === 'All') {
        delete filters.managerStatus;
      }
    } else {
      // Admins/Super Admins
      if (req.query.needsAdminApproval === 'true') {
        filters.managerStatus = 'Approved';
        filters.adminStatus = 'Pending';
      }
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
    const filters = { ...req.query };
    if (req.user.isEmployee) {
      if (req.user.role?.toLowerCase() === 'manager') {
        filters.managerId = req.user.id;
      } else {
        filters.employeeId = req.user.id;
      }
    }
    const data = await leaveService.monthlySummary(filters);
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
