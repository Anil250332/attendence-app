const dayjs = require('dayjs');
const PDFDocument = require('pdfkit');
const { query, transaction } = require('../config/db');
const { daysInMonth, monthBounds } = require('../utils/dates');
const { writeAudit } = require('./audit.service');

// Fixed salary cycle: always 30 days
const SALARY_CYCLE_DAYS = 30;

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
  s.adjustment_review AS adjustmentReview,
  s.adjustment_amount AS adjustmentAmount,
  s.status,
  s.processed_by_admin_id AS processedByAdminId,
  s.created_at AS createdAt,
  s.updated_at AS updatedAt
`;

/**
 * Calculate attendance totals for an employee in a given month.
 * 
 * LOGIC:
 * - One day salary = baseSalary / 30
 * - Working Days = Present + WFH + Late + HalfDay (from attendance records)
 * - Days without any record (up to today or end of month) = counted as Absent
 * - Leave = Paid (max 1 for eligible) + Unpaid + Unapproved (2x penalty)
 * - Deduction = (unpaidLeaves × perDay) + (halfDays × 0.5 × perDay) + (absent × perDay) + (unapprovedLeaves × 2 × perDay)
 */
async function calculateAttendanceTotals(connection, employeeId, year, month, isPaidLeaveEligible = false) {
  const { autoCloseIncompleteSessions } = require('./attendance.service');
  await autoCloseIncompleteSessions();

  const { startDate, endDate } = monthBounds(year, month);

  // Get working days configuration
  const { getSetting } = require('./settings.service');
  const config = await getSetting('office_timings').catch(() => null);
  const workingDaysList = config?.workingDays || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const sql = `SELECT
       SUM(status = 'Present') AS present_days,
       SUM(status = 'WFH') AS wfh_days,
       SUM(status = 'Late') AS late_days,
       SUM(status = 'HalfDay') AS half_days,
       SUM(status = 'Leave') AS leave_days,
       SUM(status = 'Absent') AS absent_days,
       SUM(status = 'UnapprovedLeave') AS unapproved_leave_days,
       SUM(status = 'Holiday') AS holiday_days,
       COUNT(*) AS total_records
     FROM attendance
     WHERE employee_id = :employeeId
       AND date BETWEEN :startDate AND :endDate`;

  const params = { employeeId, startDate, endDate };
  const rows = connection ? (await connection.execute(sql, params))[0] : await query(sql, params);
  const totals = rows[0] || {};

  const presentDays = Number(totals.present_days || 0);
  const wfhDays = Number(totals.wfh_days || 0);
  const lateDays = Number(totals.late_days || 0);
  const halfDays = Number(totals.half_days || 0);
  const leaveDays = Number(totals.leave_days || 0);
  const absentDays = Number(totals.absent_days || 0);
  const unapprovedLeaveDays = Number(totals.unapproved_leave_days || 0);
  const holidayDays = Number(totals.holiday_days || 0);
  const totalRecords = Number(totals.total_records || 0);

  // Calculate unaccounted working days (days with no attendance record)
  const now = dayjs();
  const monthEnd = dayjs(endDate);
  const monthStart = dayjs(startDate);
  const effectiveEnd = (year === now.year() && month === now.month() + 1)
    ? now.subtract(1, 'day')  // For current month: count up to yesterday
    : monthEnd;               // For past months: count entire month

  let totalWorkingDays = 0;
  let cursor = monthStart;
  while (!cursor.isAfter(effectiveEnd, 'day')) {
    const dayName = cursor.format('ddd');
    if (workingDaysList.includes(dayName)) {
      totalWorkingDays++;
    }
    cursor = cursor.add(1, 'day');
  }

  // Unaccounted days = working days that have no attendance record
  const accountedDays = presentDays + wfhDays + lateDays + halfDays + leaveDays + absentDays + unapprovedLeaveDays + holidayDays;
  const unaccountedAbsent = Math.max(0, totalWorkingDays - accountedDays);

  // Total raw deductible days (Leaves + Explicit Absents + Unaccounted days)
  const totalRawDeductibleDays = leaveDays + absentDays + unaccountedAbsent;

  // PAID LEAVE LOGIC: 
  // If eligible, only apply the paid leave benefit if they have actually applied for a leave (leaveDays >= 1).
  // If they are just absent without leave application, paidLeaves remains 0.
  const paidLeaves = (isPaidLeaveEligible && leaveDays >= 1) ? 1 : 0;

  // Calculate final display counts:
  // 1. Leave Days distribution
  const finalPaidLeavesFromLeaveStatus = Math.min(leaveDays, paidLeaves);
  const remainingPaidBenefit = paidLeaves - finalPaidLeavesFromLeaveStatus;
  const finalUnpaidLeaves = Math.max(0, leaveDays - finalPaidLeavesFromLeaveStatus);

  // 2. Absent Days distribution (including unaccounted)
  const totalRawAbsent = absentDays + unaccountedAbsent;
  const absentCoveredByPaidBenefit = Math.min(totalRawAbsent, remainingPaidBenefit);
  const finalTotalAbsent = Math.max(0, totalRawAbsent - absentCoveredByPaidBenefit);

  // 1. Calculate actual work (excluding leaves and holidays)
  const actualWork = presentDays + wfhDays + lateDays + (halfDays * 0.5);

  // 2. Calculate total deduction days based on WORKING DAYS (Mon-Sat) baseline
  // This ensures Sundays are "cut" (excluded) from the unpaid count.
  const totalDeductionDays = Math.max(0, totalWorkingDays - (actualWork + paidLeaves));

  // 3. Break down deductions into Unpaid Leaves and Absents for display
  const finalUnpaidLeavesDisplay = Math.min(totalDeductionDays, leaveDays - (paidLeaves > 0 && leaveDays > 0 ? 1 : 0));
  const finalAbsentDisplay = Math.max(0, totalDeductionDays - finalUnpaidLeavesDisplay);

  // 4. For final payout calculation, we still use the 30-day baseline indirectly
  // Because if you missed 5 working days, you are paid for (30 - 5) = 25 days.
  const totalAccountedPaidDays = Math.max(0, SALARY_CYCLE_DAYS - totalDeductionDays);

  return {
    totalPresent: Number(totalAccountedPaidDays.toFixed(2)),
    presentDays,
    wfhDays,
    lateDays,
    halfDays,
    totalLeaves: leaveDays,
    paidLeaves: paidLeaves,
    unpaidLeaves: Number(finalUnpaidLeavesDisplay.toFixed(2)),
    totalAbsent: Number(finalAbsentDisplay.toFixed(2)),
    unapprovedLeaves: unapprovedLeaveDays,
    totalWfh: wfhDays,
    totalLate: lateDays,
    totalHalfDays: halfDays,
    totalWorkingDays,
    holidayDays: holidayDays
  };
}

function computeDeductions(totals, baseSalary) {
  const oneDaySalary = baseSalary / SALARY_CYCLE_DAYS;

  // Deduction breakdown:
  // 1. Unpaid leaves × per day
  const unpaidLeaveDeduction = totals.unpaidLeaves * oneDaySalary;
  // 2. Half days × 0.5 × per day
  const halfDayDeduction = totals.halfDays * 0.5 * oneDaySalary;
  // 3. Absent days × per day  
  const absentDeduction = totals.totalAbsent * oneDaySalary;
  // 4. Unapproved leave × 2 × per day (DOUBLE penalty)
  const unapprovedDeduction = totals.unapprovedLeaves * 2 * oneDaySalary;

  const totalDeductions = unpaidLeaveDeduction + halfDayDeduction + absentDeduction + unapprovedDeduction;
  const deductions = Number(totalDeductions.toFixed(2));
  const finalSalary = Math.max(0, Number((baseSalary - deductions).toFixed(2)));

  return { deductions, finalSalary, oneDaySalary: Number(oneDaySalary.toFixed(2)) };
}

async function calculateSalary(payload, adminId) {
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
      const { deductions, finalSalary, oneDaySalary } = computeDeductions(totals, baseSalary);

      await connection.execute(
        `INSERT INTO salaries
         (employee_id, month, year, base_salary, total_present, total_leaves, unpaid_leaves, deductions, final_salary, status, processed_by_admin_id, total_wfh, total_late, total_half_days, total_absent)
         VALUES
         (:employeeId, :month, :year, :baseSalary, :totalPresent, :totalLeaves, :unpaidLeaves, :deductions, :finalSalary, 'Processed', :adminId, :totalWfh, :totalLate, :totalHalfDays, :totalAbsent)
         ON DUPLICATE KEY UPDATE
           base_salary = VALUES(base_salary), total_present = VALUES(total_present), total_leaves = VALUES(total_leaves), unpaid_leaves = VALUES(unpaid_leaves),
           deductions = VALUES(deductions), final_salary = VALUES(final_salary), status = 'Processed', processed_by_admin_id = VALUES(processed_by_admin_id),
           total_wfh = VALUES(total_wfh), total_late = VALUES(total_late), total_half_days = VALUES(total_half_days), total_absent = VALUES(total_absent)`,
        {
          employeeId: employee.id, month: payload.month, year: payload.year, baseSalary,
          totalPresent: totals.totalPresent, totalLeaves: totals.totalLeaves, unpaidLeaves: totals.unpaidLeaves,
          deductions, finalSalary, adminId, totalWfh: totals.totalWfh, totalLate: totals.totalLate, totalHalfDays: totals.totalHalfDays, totalAbsent: totals.totalAbsent
        }
      );

      const [updatedRows] = await connection.execute(
        `SELECT s.*, e.name as employeeName, e.is_paid_leave_eligible FROM salaries s JOIN employees e ON e.id = s.employee_id 
         WHERE s.employee_id = :employeeId AND s.month = :month AND s.year = :year LIMIT 1`,
        { employeeId: employee.id, month: payload.month, year: payload.year }
      );

      const row = updatedRows[0];
      if (row) {
        // Attach computed fields not stored in DB
        row.paidLeaves = totals.paidLeaves;
        row.presentDays = totals.presentDays;
        row.wfhDays = totals.wfhDays;
        row.lateDays = totals.lateDays;
        row.halfDays = totals.halfDays;
        row.unapprovedLeaves = totals.unapprovedLeaves;
        row.holidayDays = totals.holidayDays;
        row.oneDaySalary = oneDaySalary;
        row.salaryCycleDays = SALARY_CYCLE_DAYS;
        row.isPaidLeaveEligible = !!employee.is_paid_leave_eligible;
        row.totalWorkingDays = totals.totalWorkingDays;
      }
      salaries.push(row);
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
    // 1. Check if a processed salary record already exists
    const rows = await query(`SELECT ${salarySelect} FROM salaries s JOIN employees e ON e.id = s.employee_id WHERE s.employee_id = :employeeId AND s.month = :month AND s.year = :year LIMIT 1`, { employeeId: emp.id, month, year });
    const existingRecord = rows && rows.length > 0 ? rows[0] : null;

    // 2. Use snapshot baseSalary if record exists, otherwise use current salary
    const baseSalary = existingRecord ? Number(existingRecord.baseSalary) : Number(emp.baseSalary);

    // 3. Calculate live attendance totals
    const totals = await calculateAttendanceTotals(null, emp.id, year, month, !!emp.is_paid_leave_eligible);

    // 4. Manual calculation to avoid any function shadowing or stale data issues
    const oneDaySalaryRaw = baseSalary / SALARY_CYCLE_DAYS;

    const liveUnpaidDeduction = Number(totals.unpaidLeaves || 0) * oneDaySalaryRaw;
    const liveHalfDayDeduction = Number(totals.halfDays || 0) * 0.5 * oneDaySalaryRaw;
    const liveAbsentDeduction = Number(totals.totalAbsent || 0) * oneDaySalaryRaw;
    const liveUnapprovedDeduction = Number(totals.unapprovedLeaves || 0) * 2 * oneDaySalaryRaw;

    const liveTotalDeductions = Number((liveUnpaidDeduction + liveHalfDayDeduction + liveAbsentDeduction + liveUnapprovedDeduction).toFixed(2));
    const liveFinalSalary = Math.max(0, Number((baseSalary - liveTotalDeductions).toFixed(2)));

    // 5. Decide status and finalized state
    const currentStatus = existingRecord?.status || 'Pending';
    // BUG FIX: Only 'Paid' status should lock the salary. 
    // 'Processed' records should still show live updates if attendance changes.
    const isLocked = currentStatus === 'Paid';

    results.push({
      id: existingRecord?.id || `temp-${emp.id}`,
      employeeId: emp.id,
      empId: emp.empId,
      employeeName: emp.employeeName,
      baseSalary: baseSalary,
      month, year,
      // Live attendance metrics
      totalPresent: Number(totals.totalPresent || 0),
      presentDays: Number(totals.presentDays || 0),
      wfhDays: Number(totals.wfhDays || 0),
      lateDays: Number(totals.lateDays || 0),
      halfDays: Number(totals.halfDays || 0),
      totalLeaves: Number(totals.totalLeaves || 0),
      paidLeaves: Number(totals.paidLeaves || 0),
      unpaidLeaves: Number(totals.unpaidLeaves || 0),
      unapprovedLeaves: Number(totals.unapprovedLeaves || 0),
      totalAbsent: Number(totals.totalAbsent || 0),
      totalWfh: Number(totals.totalWfh || 0),
      totalLate: Number(totals.totalLate || 0),
      totalHalfDays: Number(totals.totalHalfDays || 0),
      holidayDays: Number(totals.holidayDays || 0),
      totalWorkingDays: Number(totals.totalWorkingDays || 0),
      // Salary calculations: Use DB values ONLY if locked (Paid)
      deductions: isLocked ? Number(existingRecord.deductions || 0) : liveTotalDeductions,
      finalSalary: isLocked ? Number(existingRecord.finalSalary || 0) : liveFinalSalary,
      adjustmentReview: existingRecord?.adjustmentReview || null,
      adjustmentAmount: existingRecord?.adjustmentAmount ? Number(existingRecord.adjustmentAmount) : null,
      oneDaySalary: Number(oneDaySalaryRaw.toFixed(2)),
      salaryCycleDays: SALARY_CYCLE_DAYS,
      isPaidLeaveEligible: !!emp.is_paid_leave_eligible,
      status: currentStatus
    });
  }
  return (filters.status && filters.status !== 'All') ? results.filter(r => r.status === filters.status) : results;
}

async function updateStatus(payload, adminId) {
  const { salaryId, status, adjustmentReview, adjustmentAmount, employeeId, month, year } = payload;

  return transaction(async (connection) => {
    const isTemp = typeof salaryId === 'string' && salaryId.startsWith('temp-');

    if (isTemp) {
      // For temporary records, we need to ensure the record exists first.
      // We can use the calculateSalary logic or a direct INSERT.
      // Let's do a direct INSERT with provided adjustment if possible.
      const emp = await query(`SELECT base_salary, is_paid_leave_eligible FROM employees WHERE id = :employeeId`, { employeeId });
      const totals = await calculateAttendanceTotals(connection, employeeId, year, month, !!emp[0]?.is_paid_leave_eligible);
      const baseSalary = Number(emp[0]?.base_salary || 0);
      const { deductions, finalSalary } = computeDeductions(totals, baseSalary);

      await connection.execute(
        `INSERT INTO salaries 
         (employee_id, month, year, base_salary, total_present, total_leaves, unpaid_leaves, deductions, final_salary, status, processed_by_admin_id, adjustment_review, adjustment_amount)
         VALUES 
         (:employeeId, :month, :year, :baseSalary, :totalPresent, :totalLeaves, :unpaidLeaves, :deductions, :finalSalary, :status, :adminId, :adjustmentReview, :adjustmentAmount)
         ON DUPLICATE KEY UPDATE 
           status = :status, 
           processed_by_admin_id = :adminId,
           adjustment_review = :adjustmentReview,
           adjustment_amount = :adjustmentAmount`,
        {
          employeeId, month, year, baseSalary,
          totalPresent: totals.totalPresent, totalLeaves: totals.totalLeaves, unpaidLeaves: totals.unpaidLeaves,
          deductions, finalSalary, status, adminId,
          adjustmentReview: adjustmentReview || null,
          adjustmentAmount: adjustmentAmount || null
        }
      );
    } else {
      // Build update query dynamically for existing records
      let updateSql = `UPDATE salaries SET status = :status, processed_by_admin_id = :adminId`;
      const params = { salaryId, status, adminId };

      if (adjustmentReview !== undefined) {
        updateSql += `, adjustment_review = :adjustmentReview`;
        params.adjustmentReview = adjustmentReview;
      }
      if (adjustmentAmount !== undefined) {
        updateSql += `, adjustment_amount = :adjustmentAmount`;
        params.adjustmentAmount = adjustmentAmount;
      }

      updateSql += ` WHERE id = :salaryId`;
      await connection.execute(updateSql, params);
    }

    const [rows] = await connection.execute(
      `SELECT ${salarySelect} FROM salaries s JOIN employees e ON e.id = s.employee_id 
       WHERE (s.id = :salaryId) OR (s.employee_id = :employeeId AND s.month = :month AND s.year = :year) LIMIT 1`,
      { salaryId: isTemp ? -1 : salaryId, employeeId, month, year }
    );

    const updated = rows[0];

    if (updated) {
      await writeAudit(connection, {
        module: 'salary',
        entityId: updated.id,
        action: 'update_status',
        adminId,
        newValue: { status, adjustmentReview, adjustmentAmount }
      });
    }

    return updated;
  });
}

async function getPayslip(params) {
  const { employeeId, month, year } = params;
  const rows = await query(
    `SELECT ${salarySelect}, e.email, e.department, e.role as empRole, e.joining_date, e.is_paid_leave_eligible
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

  const row = rows[0];
  const baseSalary = Number(row.baseSalary || 0);
  row.oneDaySalary = Number((baseSalary / SALARY_CYCLE_DAYS).toFixed(2));
  row.salaryCycleDays = SALARY_CYCLE_DAYS;

  return row;
}

async function renderPayslipPdf(data) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const oneDaySalary = Number(data.baseSalary) / SALARY_CYCLE_DAYS;

    // Header
    doc.fontSize(20).text('PAYSLIP', { align: 'center' });
    doc.fontSize(10).text(`${dayjs().month(data.month - 1).format('MMMM')} ${data.year}`, { align: 'center' });
    doc.moveDown(2);

    // Employee Details
    doc.fontSize(12).text(`Employee Name: ${data.employeeName}`);
    doc.text(`Employee ID: ${data.empId}`);
    doc.text(`Department: ${data.department}`);
    doc.moveDown();

    // Salary Details
    doc.text('------------------------------------------');
    doc.text(`Base Salary: ₹${Number(data.baseSalary).toLocaleString('en-IN')}`);
    doc.text(`Salary Cycle: ${SALARY_CYCLE_DAYS} Days`);
    doc.text(`One Day Salary: ₹${oneDaySalary.toFixed(2)}`);
    doc.moveDown(0.5);
    doc.text(`Present Days: ${data.totalPresent}`);
    doc.text(`Total Leaves: ${data.totalLeaves}`);
    doc.text(`Unpaid Leaves: ${data.unpaidLeaves}`);
    doc.text(`Half Days: ${data.totalHalfDays}`);
    doc.text(`Absent Days: ${data.totalAbsent}`);
    doc.moveDown(0.5);
    doc.fillColor('red').text(`Deductions: -₹${Number(data.deductions).toLocaleString('en-IN')}`);
    doc.fillColor('black').text('------------------------------------------');
    doc.fontSize(14).font('Helvetica-Bold').text(`Net Payable: ₹${Number(data.finalSalary).toLocaleString('en-IN')}`);

    doc.end();
  });
}

module.exports = {
  calculateSalary,
  calculateAttendanceTotals,
  listSalaries,
  updateStatus,
  getPayslip,
  renderPayslipPdf
};
