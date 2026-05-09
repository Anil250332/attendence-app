const dailyReportService = require('../services/daily-report.service');

async function myTodayStatus(req, res, next) {
  try {
    const data = await dailyReportService.getTodayStatus(req.user.id);
    res.json({
      success: true,
      message: 'Today daily report status fetched successfully',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function myReports(req, res, next) {
  try {
    const result = await dailyReportService.listMyReports(req.user.id, req.query);
    res.json({
      success: true,
      message: 'Daily reports fetched successfully',
      ...result
    });
  } catch (error) {
    next(error);
  }
}

async function submitToday(req, res, next) {
  try {
    const data = await dailyReportService.submitTodayReport(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Daily report submitted successfully',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function managerReports(req, res, next) {
  try {
    const result = await dailyReportService.listManagerReports(req.user.id, req.query);
    res.json({
      success: true,
      message: 'Team daily reports fetched successfully',
      ...result
    });
  } catch (error) {
    next(error);
  }
}

async function managerReportDetails(req, res, next) {
  try {
    const data = await dailyReportService.getManagerReport(req.user.id, req.params.id);
    res.json({
      success: true,
      message: 'Daily report fetched successfully',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function managerToday(req, res, next) {
  try {
    const data = await dailyReportService.listManagerToday(req.user.id);
    res.json({
      success: true,
      message: 'Today team daily report status fetched successfully',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function enableToday(req, res, next) {
  try {
    const data = await dailyReportService.enableTodayReport(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: 'Daily report submission enabled successfully',
      data
    });
  } catch (error) {
    next(error);
  }
}

async function adminReports(req, res, next) {
  try {
    const result = await dailyReportService.listAdminReports(req.query);
    res.json({
      success: true,
      message: 'Daily reports fetched successfully',
      ...result
    });
  } catch (error) {
    next(error);
  }
}

async function adminReportDetails(req, res, next) {
  try {
    const data = await dailyReportService.getAdminReport(req.params.id);
    res.json({
      success: true,
      message: 'Daily report fetched successfully',
      data
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  myTodayStatus,
  myReports,
  submitToday,
  managerReports,
  managerToday,
  managerReportDetails,
  enableToday,
  adminReports,
  adminReportDetails
};
