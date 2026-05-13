const dayjs = require('dayjs');
const PDFDocument = require('pdfkit');
const { query, transaction } = require('../config/db');
const { daysInMonth, monthBounds } = require('../utils/dates');
const { writeAudit } = require('./audit.service');

const salarySelect = `
  s.id,
  s.employee_id AS employeeId,
  e.emp_id AS empId,
  e.name AS employeeName,
  s.month,
  s.year,
  s.base_salary AS baseSalary,
  s.total_present AS totalPresent,
  s.total_leaves AS totalLeaves,
  s.unpaid_leaves AS unpaidLeaves,
  s.total_wfh AS totalWfh,
  s.total_late AS totalLate,
  s.total_half_days AS totalHalfDays,
  s.total_absent AS totalAbsent,
  s.deductions,
  s.final_salary AS finalSalary,
  s.status,
  s.processed_by_admin_id AS processedByAdminId,
  s.created_at AS createdAt,
  s.updated_at AS updatedAt
`;

async function getYearlyLeaveBalance(employeeId, year, month, isPaidLeaveEligible) {
  if (!isPaidLeaveEligible) return { availableAtStart: 0, usedInPast: 0, earnedTillNow: 0 };

  // System starts from current month (May 2026) as per user request to "keep only 1 for now"
  const systemStartMonth = 5; 
  const startMonth = Math.max(systemStartMonth, 1); 
  
  // If we are before the start month, they have 0
  if (month < startMonth) return { availableAtStart: 0, usedInPast: 0, earnedTillNow: 0 };

  const { startDate } = monthBounds(year, startMonth);
  const { endDate } = monthBounds(year, month);
  
  const sql = `SELECT 
      MONTH(date) as month,
      SUM(status = 'Leave') as leaves
    FROM attendance 
    WHERE employee_id = :employeeId 
      AND date BETWEEN :startDate AND :endDate
    GROUP BY MONTH(date)
    ORDER BY month ASC`;

  const rows = await query(sql, { employeeId, startDate, endDate });
  
  let totalUsed = 0;
  let carryForward = 0;

  // Simulate month by month to handle carry forward correctly
  for (let m = startMonth; m <= month; m++) {
    const monthData = rows.find(r => r.month === m);
    const leavesInMonth = Number(monthData?.leaves || 0);
    
    const availableThisMonth = 1 + carryForward;
    const paidThisMonth = Math.min(leavesInMonth, availableThisMonth);
    
    if (m < month) {
      totalUsed += paidThisMonth;
      carryForward = availableThisMonth - paidThisMonth;
    } else {
      // Current month: subtract what is already used this month
      return {
        availableAtStart: availableThisMonth,
        remainingBalance: availableThisMonth - paidThisMonth,
        usedInPast: totalUsed,
        earnedTillNow: (month - startMonth) + 1 
      };
    }
  }

  return { availableAtStart: 1, remainingBalance: 1, usedInPast: 0, earnedTillNow: (month - startMonth) + 1 };
}

async function calculateAttendanceTotals(connection, employeeId, year, month, isPaidLeaveEligible = true) {
  const { autoCloseIncompleteSessions } = require('./attendance.service');
  await autoCloseIncompleteSessions();

  const { startDate, endDate } = monthBounds(year, month);
  const sql = `SELECT
       SUM(status IN ('Present', 'Late', 'WFH')) AS active_days,
       SUM(status = 'Late') AS late,
       SUM(status = 'WFH') AS wfh,
       SUM(status = 'HalfDay') AS half_days,
       SUM(status = 'Leave') AS leaves,
       SUM(status = 'Absent') AS absents,
       SUM(status = 'Holiday') AS manual_holidays
     FROM attendance
     WHERE employee_id = :employeeId
       AND date BETWEEN :startDate AND :endDate`;
  
  const params = { employeeId, startDate, endDate };
  const rows = connection ? (await connection.execute(sql, params))[0] : await query(sql, params);
  const totals = rows[0] || {};

  // Fetch Current Settings
  const { getSetting } = require('./settings.service');
  const config = await getSetting('office_timings').catch(() => null);
  const workingDaysList = config?.workingDays || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const totalDaysInMonth = daysInMonth(year, month);
  const startOfMonth = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);
  
  let paidOffDays = 0;
  for (let d = 0; d < totalDaysInMonth; d++) {
    const currentDay = startOfMonth.add(d, 'day');
    const dayName = currentDay.format('ddd'); // Mon, Tue...
    
    // If this day is NOT a working day, it's a Paid Holiday
    if (!workingDaysList.includes(dayName)) {
      paidOffDays++;
    }
  }

  const activeDays = Number(totals.active_days || 0);
  const halfDays = Number(totals.half_days || 0);
  const leaves = Number(totals.leaves || 0);
  const absents = Number(totals.absents || 0);
  const manualHolidays = Number(totals.manual_holidays || 0);

  // --- NEW CUMULATIVE LEAVE LOGIC ---
  const leaveBalanceInfo = await getYearlyLeaveBalance(employeeId, year, month, isPaidLeaveEligible);
  
  // Paid Leaves allowed this month = min(leaves taken, balance available)
  const paidLeaves = Math.min(leaves, leaveBalanceInfo.availableAtStart);
  const unpaidLeavesCount = (leaves > paidLeaves ? leaves - paidLeaves : 0) + absents + (halfDays * 0.5);

  // Total Paid Days = Active Work + HalfDay(as 0.5) + Paid Leave + All Official Holidays (paidOffDays)
  const totalPresent = activeDays + (halfDays * 0.5) + paidLeaves + paidOffDays + manualHolidays;

  return {
    totalPresent: Number(totalPresent.toFixed(2)),
    unpaidLeaves: Number(unpaidLeavesCount.toFixed(2)),
    totalLate: Number(totals.late || 0),
    totalWfh: Number(totals.wfh || 0),
    totalHalfDays: halfDays,
    totalAbsent: absents,
    totalLeaves: leaves,
    paidLeaves: paidLeaves, // Added: actual paid leaves used this month
    paidLeaveBalance: Math.max(0, leaveBalanceInfo.availableAtStart - paidLeaves)
  };
}

async function calculateSalary(payload, adminId) {
  const totalDays = daysInMonth(payload.year, payload.month);
  const employeeFilter = payload.employeeId ? 'AND id = :employeeId' : '';

  const employees = await query(
    `SELECT id, base_salary, name, emp_id, is_paid_leave_eligible FROM employees WHERE status = 'Active' ${employeeFilter}`,
    { employeeId: payload.employeeId || null }
  );

  return transaction(async (connection) => {
    const salaries = [];
    for (const employee of employees) {
      const totals = await calculateAttendanceTotals(connection, employee.id, payload.year, payload.month, !!employee.is_paid_leave_eligible);
      const baseSalary = Number(employee.base_salary || 0);
      const perDaySalary = baseSalary / totalDays;

      const deductions = Number((totals.unpaidLeaves * perDaySalary).toFixed(2));
      const finalSalary = Math.max(0, Number((baseSalary - deductions).toFixed(2)));

      await connection.execute(
        `INSERT INTO salaries
         (employee_id, month, year, base_salary, total_present, total_leaves, unpaid_leaves, deductions, final_salary, status, processed_by_admin_id, total_wfh, total_late, total_half_days, total_absent)
         VALUES
         (:employeeId, :month, :year, :baseSalary, :totalPresent, :totalLeaves, :unpaidLeaves, :deductions, :finalSalary, 'Processed', :adminId, :totalWfh, :totalLate, :totalHalfDays, :totalAbsent)
         ON DUPLICATE KEY UPDATE
           base_salary = VALUES(base_salary), total_present = VALUES(total_present), total_leaves = VALUES(total_leaves), unpaid_leaves = VALUES(unpaid_leaves),
           deductions = VALUES(deductions), final_salary = VALUES(final_salary), status = 'Processed', processed_by_admin_id = VALUES(processed_by_admin_id)`,
        {
          employeeId: employee.id, month: payload.month, year: payload.year, baseSalary,
          totalPresent: totals.totalPresent, totalLeaves: totals.totalLeaves, unpaidLeaves: totals.unpaidLeaves,
          deductions, finalSalary, adminId, totalWfh: totals.totalWfh, totalLate: totals.totalLate, totalHalfDays: totals.totalHalfDays, totalAbsent: totals.totalAbsent
        }
      );

      const [updatedRows] = await connection.execute(
        `SELECT s.*, e.name as employeeName FROM salaries s JOIN employees e ON e.id = s.employee_id 
         WHERE s.employee_id = :employeeId AND s.month = :month AND s.year = :year LIMIT 1`,
        { employeeId: employee.id, month: payload.month, year: payload.year }
      );
      salaries.push(updatedRows[0]);
    }
    return salaries;
  });
}

async function listSalaries(filters) {
  const month = parseInt(filters.month) || (dayjs().month() + 1);
  const year = parseInt(filters.year) || dayjs().year();
  const employees = await query(`SELECT id, name AS employeeName, emp_id AS empId, base_salary AS baseSalary, is_paid_leave_eligible FROM employees WHERE status = 'Active' ORDER BY name ASC`);

  const results = [];
  for (const emp of employees) {
    const rows = await query(`SELECT ${salarySelect} FROM salaries s JOIN employees e ON e.id = s.employee_id WHERE s.employee_id = :employeeId AND s.month = :month AND s.year = :year LIMIT 1`, { employeeId: emp.id, month, year });
    
    if (rows && rows.length > 0) {
      results.push(rows[0]);
    } else {
      const totals = await calculateAttendanceTotals(null, emp.id, year, month, !!emp.is_paid_leave_eligible);
      const totalDays = daysInMonth(year, month);
      const perDaySalary = Number(emp.baseSalary) / totalDays;
      const deductions = Math.round(totals.unpaidLeaves * perDaySalary);
      const finalSalary = Math.max(0, Math.round(Number(emp.baseSalary) - deductions));

      results.push({
        id: `temp-${emp.id}`, employeeId: emp.id, empId: emp.empId, employeeName: emp.employeeName, baseSalary: emp.baseSalary,
        month, year, totalPresent: totals.totalPresent, unpaidLeaves: totals.unpaidLeaves, status: 'Pending',
        totalLeaves: totals.totalLeaves,
        paidLeaves: totals.paidLeaves, // Added missing field
        deductions, finalSalary, totalWfh: totals.totalWfh, totalLate: totals.totalLate, totalHalfDays: totals.totalHalfDays, totalAbsent: totals.totalAbsent
      });
    }
  }
  return (filters.status && filters.status !== 'All') ? results.filter(r => r.status === filters.status) : results;
}

async function updateStatus(payload, adminId) {
  const { salaryId, status } = payload;
  
  return transaction(async (connection) => {
    await connection.execute(
      `UPDATE salaries SET status = :status, processed_by_admin_id = :adminId WHERE id = :salaryId`,
      { salaryId, status, adminId }
    );

    const [rows] = await connection.execute(
      `SELECT ${salarySelect} FROM salaries s JOIN employees e ON e.id = s.employee_id WHERE s.id = :salaryId LIMIT 1`,
      { salaryId }
    );

    const updated = rows[0];

    if (updated) {
      await writeAudit(connection, {
        module: 'salary',
        entityId: salaryId,
        action: 'update_status',
        adminId,
        newValue: { status }
      });
    }

    return updated;
  });
}

async function getPayslip(params) {
  const { employeeId, month, year } = params;
  const rows = await query(
    `SELECT ${salarySelect}, e.email, e.department, e.role as empRole, e.joining_date
     FROM salaries s 
     JOIN employees e ON e.id = s.employee_id 
     WHERE s.employee_id = :employeeId AND s.month = :month AND s.year = :year LIMIT 1`,
    { employeeId, month, year }
  );

  if (!rows[0]) {
    const error = new Error('Salary record not found for this period.');
    error.status = 404;
    throw error;
  }

  return rows[0];
}

async function renderPayslipPdf(data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.fontSize(20).text('PAYSLIP', { align: 'center' });
    doc.fontSize(10).text(`${dayjs().month(data.month-1).format('MMMM')} ${data.year}`, { align: 'center' });
    doc.moveDown(2);

    // Employee Details
    doc.fontSize(12).text(`Employee Name: ${data.employeeName}`);
    doc.text(`Employee ID: ${data.empId}`);
    doc.text(`Department: ${data.department}`);
    doc.moveDown();

    // Salary Details
    doc.text('------------------------------------------');
    doc.text(`Base Salary: ${data.baseSalary}`);
    doc.text(`Total Present Days: ${data.totalPresent}`);
    doc.text(`Unpaid Leaves: ${data.unpaidLeaves}`);
    doc.fillColor('red').text(`Deductions: -${data.deductions}`);
    doc.fillColor('black').text('------------------------------------------');
    doc.fontSize(14).font('Helvetica-Bold').text(`Net Payable: ${data.finalSalary}`);
    
    doc.end();
  });
}

module.exports = { 
  calculateSalary, 
  listSalaries, 
  getYearlyLeaveBalance, 
  updateStatus, 
  getPayslip, 
  renderPayslipPdf 
};
