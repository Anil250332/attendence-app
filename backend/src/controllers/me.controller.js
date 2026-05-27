const meService = require('../services/me.service');

async function getProfile(req, res, next) {
  try {
    const data = await meService.getMyProfile(req.user.id);
    res.json({
      success: true,
      message: "Profile fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function getAttendance(req, res, next) {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : 30;
    const data = await meService.getMyAttendance(req.user.id, limit);
    res.json({
      success: true,
      message: "Attendance history fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function getLeaves(req, res, next) {
  try {
    const data = await meService.getMyLeaves(req.user.id);
    res.json({
      success: true,
      message: "Leave requests fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function getSalaries(req, res, next) {
  try {
    const data = await meService.getMySalaries(req.user.id);
    res.json({
      success: true,
      message: "Salary history fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const data = await meService.changeMyPassword(req.user.id, req.body);
    res.json({
      success: true,
      message: "Password changed successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function markAttendance(req, res, next) {
  try {
    console.log('--- Attendance Upload Start ---');
    console.log('Body:', req.body);
    console.log('File:', req.file ? `Received: ${req.file.filename}` : 'No file received');
    console.log('User ID:', req.user.id);
    const payload = {
      type: req.body.type,
      photo: req.file ? req.file.filename : null,
      location: req.body.location || null
    };
    const data = await meService.markMyAttendance(req.user.id, payload);
    res.json({
      success: true,
      message: data.message,
      data: data
    });
  } catch (error) {
    console.error('--- Attendance Error ---', error.message);
    next(error);
  }
}

async function applyLeave(req, res, next) {
  try {
    const data = await meService.applyForLeave(req.user.id, req.body);
    res.json({
      success: true,
      message: data.message,
      data: data
    });
  } catch (error) {
    next(error);
  }
}

async function registerPushToken(req, res, next) {
  try {
    await meService.updatePushToken(req.user.id, req.body.token);
    res.json({
      success: true,
      message: "Push token registered successfully"
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProfile,
  getAttendance,
  getLeaves,
  getSalaries,
  changePassword,
  markAttendance,
  applyLeave,
  registerPushToken
};
