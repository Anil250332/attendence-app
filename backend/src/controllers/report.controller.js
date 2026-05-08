const reportService = require('../services/report.service');

async function getSummary(req, res, next) {
  try {
    const days = parseInt(req.query.days) || 7;
    const data = await reportService.getDashboardSummary(req.user.id, days);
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
    const data = await reportService.getDashboardSummary(req.user.id);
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

