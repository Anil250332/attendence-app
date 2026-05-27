const attendanceService = require('../services/attendance.service');

async function list(req, res, next) {
  try {
    const filters = { ...req.query };

    // Data visibility restriction
    if (req.user.isEmployee) {
      if (req.user.role?.toLowerCase() === 'manager') {
        // Managers see their own and their subordinates' attendance
        // Note: The service should handle the OR condition if both are provided, 
        // but typically a manager wants to see their team.
        filters.managerId = req.user.id;
      } else {
        // Regular employees ONLY see their own attendance
        filters.employeeId = req.user.id;
      }
    }

    const result = await attendanceService.listAttendance(filters);
    res.json({
      success: true,
      message: "Attendance records fetched successfully",
      ...result
    });
  } catch (error) {
    next(error);
  }
}

async function manual(req, res, next) {
  try {
    const data = await attendanceService.manualEntry(req.body, req.user.id);
    res.status(201).json({
      success: true,
      message: "Manual attendance marked successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function bulkManual(req, res, next) {
  try {
    const data = await attendanceService.manualBulkEntry(req.body, req.user.id);
    res.status(201).json({
      success: true,
      message: "Bulk attendance marked successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function patch(req, res, next) {
  try {
    const data = await attendanceService.updateAttendance(req.params.id, req.body, req.user.id);
    res.json({
      success: true,
      message: "Attendance record updated successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function stats(req, res, next) {
  try {
    const data = await attendanceService.trendStats(req.query.days);
    res.json({
      success: true,
      message: "Attendance statistics fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function checkIn(req, res, next) {
  try {
    console.log('Check-in Request Body:', req.body);
    console.log('Check-in Request File:', req.file);
    const payload = {
      photo: req.file ? req.file.filename : null,
      location: req.body.location || null
    };
    const data = await attendanceService.recordCheckIn(req.user.id, payload);
    res.status(201).json({
      success: true,
      message: "Checked in successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function checkOut(req, res, next) {
  try {
    console.log('Check-out Request Body:', req.body);
    console.log('Check-out Request File:', req.file);
    const payload = {
      photo: req.file ? req.file.filename : null,
      location: req.body.location || null
    };
    const data = await attendanceService.recordCheckOut(req.user.id, payload);
    res.json({
      success: true,
      message: "Checked out successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  list,
  manual,
  bulkManual,
  patch,
  stats,
  checkIn,
  checkOut
};
