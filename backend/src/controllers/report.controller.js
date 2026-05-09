const reportService = require('../services/report.service');

async function getSummary(req, res, next) {
  try {
    const { startDate, endDate, days } = req.query;
    const data = await reportService.getDashboardSummary(req.user.id, { startDate, endDate, days: parseInt(days) });
    
    res.json({
      success: true,
      message: "Report summary fetched successfully",
      data: data
    });
  } catch (error) {
    next(error);
  }
}


async function exportPdf(req, res, next) {
  try {
    const { startDate, endDate, days } = req.query;
    const data = await reportService.getDashboardSummary(req.user.id, { startDate, endDate, days: parseInt(days) });
    const pdf = await reportService.generateAttendancePdf(data);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-report-${new Date().toISOString().split('T')[0]}.pdf"`);
    res.send(pdf);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSummary,
  exportPdf
};
