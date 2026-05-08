const PDFDocument = require('pdfkit');
const reportRepository = require('../repositories/report.repository');
const { today } = require('../utils/dates');

async function getDashboardSummary(managerId, days = 7) {
  const currentDate = today();
  const [
    attendance, 
    leaves, 
    salary, 
    globalStats,
    topLate,
    topAbsent,
    deptAttendance,
    deptSalary,
    auditSummary
  ] = await Promise.all([
    reportRepository.getAttendanceStats(days),
    reportRepository.getLeaveDistribution(),
    reportRepository.getSalaryStats(),
    reportRepository.getGlobalStats(managerId, currentDate),
    reportRepository.getTopLateComers(days),
    reportRepository.getTopAbsenteeism(days),
    reportRepository.getDeptAttendanceStats(days),
    reportRepository.getDeptSalaryStats(),
    reportRepository.getAuditSummary()
  ]);

  return {
    ...globalStats,
    attendanceTrends: attendance,
    leaveDistribution: leaves,
    salaryHistory: salary,
    topLate,
    topAbsent,
    deptAttendance,
    deptSalary,
    auditSummary
  };
}

async function getManagerSummary(managerId) {
  return reportRepository.getManagerStats(managerId);
}

async function generateAttendancePdf(summary) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.fontSize(24).fillColor('#4F46E5').text('Attendance Summary Report', { align: 'center' });
    doc.fontSize(10).fillColor('#6B7280').text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(2);

    // Summary Section
    doc.fontSize(16).fillColor('#111827').text('Overview', { underline: true });
    doc.moveDown();
    doc.fontSize(12).fillColor('#374151');
    doc.text(`Today's Present: ${summary.today.present}`);
    doc.text(`Today's Absent: ${summary.today.absent}`);
    doc.text(`Pending Leave Requests: ${summary.pendingLeaves}`);
    doc.moveDown(2);

    // Attendance Trends Section
    doc.fontSize(16).fillColor('#111827').text('Recent Attendance Trends (Last 7 Days)', { underline: true });
    doc.moveDown();
    
    // Simple Table Header
    doc.fontSize(10).fillColor('#374151').font('Helvetica-Bold');
    doc.text('Date', 50, doc.y, { width: 100 });
    doc.text('Present', 150, doc.y, { width: 100 });
    doc.text('Absent', 250, doc.y, { width: 100 });
    doc.text('On Leave', 350, doc.y, { width: 100 });
    doc.moveDown();
    doc.font('Helvetica');

    summary.attendanceTrends.forEach(item => {
      const dateStr = new Date(item.date).toLocaleDateString();
      doc.text(dateStr, 50, doc.y, { width: 100 });
      doc.text(item.present.toString(), 150, doc.y, { width: 100 });
      doc.text(item.absent.toString(), 250, doc.y, { width: 100 });
      doc.text(item.on_leave.toString(), 350, doc.y, { width: 100 });
      doc.moveDown(0.5);
    });

    doc.end();
  });
}

module.exports = {
  getDashboardSummary,
  getManagerSummary,
  generateAttendancePdf
};
