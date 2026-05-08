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


const { autoCloseIncompleteSessions } = require('./attendance.service');

async function calculateAttendanceTotals(connection, employeeId, year, month) {
  // Ensure any missing check-outs from past days are downgraded to HalfDay before calculating totals
  await autoCloseIncompleteSessions();

  const { startDate, endDate } = monthBounds(year, month);
  const sql = `SELECT
       COUNT(*) AS totalRecords,
       SUM(status = 'Present') AS present,
       SUM(status = 'Late') AS late,
       SUM(status = 'WFH') AS wfh,
       SUM(status = 'HalfDay') AS halfDays,
       SUM(status = 'Leave') AS leaves,
       SUM(status = 'Absent') AS absent,
       SUM(status = 'Holiday') AS holidays
     FROM attendance
     WHERE employee_id = :employeeId
       AND date BETWEEN :startDate AND :endDate`;
  const params = { employeeId, startDate, endDate };

  let rows;
  if (connection) {
    const [res] = await connection.execute(sql, params);
    rows = res;
  } else {
    rows = await query(sql, params);
  }

  const totals = rows[0] || {};
  const totalRecords = Number(totals.totalRecords || 0);
  const totalDays = daysInMonth(year, month);

  const { getSetting } = require('./settings.service');
  const officeTimings = await getSetting('office_timings').catch(() => null);
  const workingDays = officeTimings?.workingDays || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayMap = { 0: 'Sun', 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };
  const offDaysIndexes = [0, 1, 2, 3, 4, 5, 6].filter(i => !workingDays.includes(dayMap[i]));

  const now = dayjs();
  const isCurrentMonth = now.year() === year && (now.month() + 1) === month;
  const daysElapsed = isCurrentMonth ? now.date() : totalDays;

  // Count Off-days (Sundays/etc.) elapsed up to today (or end of month)
  let offDaysElapsed = 0;
  let offDaysWithRecords = 0;
  const start = dayjs(`${year}-${String(month).padStart(2, '0')}-01`);

  for (let d = 1; d <= daysElapsed; d++) {
    const currentDay = start.date(d);
    if (offDaysIndexes.includes(currentDay.day())) {
      offDaysElapsed++;
    }
  }

  // Count how many off-days already have an attendance record in DB
  let sundayRows = [{ count: 0 }];
  if (offDaysIndexes.length > 0) {
    const mysqlOffDays = offDaysIndexes.map(i => i + 1); // MySQL 1=Sun
    const sundaySql = `SELECT COUNT(*) as count FROM attendance 
       WHERE employee_id = :employeeId 
       AND date BETWEEN :startDate AND :endDate 
       AND DAYOFWEEK(date) IN (${mysqlOffDays.join(',')})`;
    
    const sundayParams = {
      employeeId,
      startDate,
      endDate: isCurrentMonth ? now.format('YYYY-MM-DD') : endDate
    };

    if (connection) {
      const [res] = await connection.execute(sundaySql, sundayParams);
      sundayRows = res;
    } else {
      sundayRows = await query(sundaySql, sundayParams);
    }
  }
  
  offDaysWithRecords = Number(sundayRows[0]?.count || 0);

  const present = Number(totals.present || 0);
  const late = Number(totals.late || 0);
  const wfh = Number(totals.wfh || 0);
  const halfDays = Number(totals.halfDays || 0);
  const leaves = Number(totals.leaves || 0);
  const absent = Number(totals.absent || 0);
  const holidays = Number(totals.holidays || 0);

  // 1 paid leave allowed per month, rest are unpaid
  const unpaidLeavesFromLeaves = leaves > 1 ? leaves - 1 : 0;
  let unpaidLeaves = absent + (halfDays * 0.5) + unpaidLeavesFromLeaves;
  
  let totalPresent;

  if (totalRecords === 0) {
    // If NO data at all in DB, salary is 0
    totalPresent = 0;
    unpaidLeaves = totalDays; // Mark all days as unpaid if no data
  } else {
    // Paid Days = (Actual Records like Present/Late/WFH/Holiday/PaidLeave) + (Off-days like Sundays that have no record)
    const activeRecords = present + late + wfh + holidays + (leaves - unpaidLeavesFromLeaves) + (halfDays * 0.5);
    const freeOffDays = offDaysElapsed - offDaysWithRecords;
    totalPresent = activeRecords + freeOffDays;
  }

  return {
    totalPresent: Number(totalPresent.toFixed(1)),
    actualPresent: present,
    totalLeaves: leaves,
    unpaidLeaves: Number(unpaidLeaves.toFixed(1)),
    totalLate: late,
    totalWfh: wfh,
    totalHalfDays: halfDays,
    totalAbsent: absent
  };
}

async function calculateSalary(payload, adminId) {
  const monthDays = daysInMonth(payload.year, payload.month);
  const employeeFilter = payload.employeeId ? 'AND id = :employeeId' : '';



  const employees = await query(
    `SELECT id, base_salary, name, emp_id
     FROM employees
     WHERE status = 'Active'
     ${employeeFilter}`,
    { employeeId: payload.employeeId || null }
  );

  if (!employees.length) {
    const error = new Error('No active employees found for salary calculation.');
    error.status = 404;
    throw error;
  }

  return transaction(async (connection) => {
    const salaries = [];

    for (const employee of employees) {
      const totals = await calculateAttendanceTotals(connection, employee.id, payload.year, payload.month);
      const baseSalary = Number(payload.baseSalary || employee.base_salary || 0);
      const perDaySalary = baseSalary / monthDays;

      const deductions = Number((totals.unpaidLeaves * perDaySalary).toFixed(2));
      const finalSalary = Number((baseSalary - deductions).toFixed(2));

      const [existingRows] = await connection.execute(
        `SELECT * FROM salaries
         WHERE employee_id = :employeeId AND month = :month AND year = :year
         LIMIT 1`,
        {
          employeeId: employee.id,
          month: payload.month,
          year: payload.year
        }
      );
      const existing = existingRows[0] || null;

      await connection.execute(
        `INSERT INTO salaries
         (employee_id, month, year, base_salary, total_present, total_leaves, unpaid_leaves, deductions, final_salary, status, processed_by_admin_id, total_wfh, total_late, total_half_days, total_absent)
         VALUES
         (:employeeId, :month, :year, :baseSalary, :totalPresent, :totalLeaves, :unpaidLeaves, :deductions, :finalSalary, 'Processed', :adminId, :totalWfh, :totalLate, :totalHalfDays, :totalAbsent)
         ON DUPLICATE KEY UPDATE
           base_salary = VALUES(base_salary),
           total_present = VALUES(total_present),
           total_leaves = VALUES(total_leaves),
           unpaid_leaves = VALUES(unpaid_leaves),
           deductions = VALUES(deductions),
           final_salary = VALUES(final_salary),
           status = 'Processed',
           processed_by_admin_id = VALUES(processed_by_admin_id),
           total_wfh = VALUES(total_wfh),
           total_late = VALUES(total_late),
           total_half_days = VALUES(total_half_days),
           total_absent = VALUES(total_absent)`,
        {
          employeeId: employee.id,
          month: payload.month,
          year: payload.year,
          baseSalary,
          totalPresent: totals.totalPresent,
          totalLeaves: totals.totalLeaves,
          unpaidLeaves: totals.unpaidLeaves,
          deductions,
          finalSalary,
          adminId,
          totalWfh: totals.totalWfh,
          totalLate: totals.totalLate,
          totalHalfDays: totals.totalHalfDays,
          totalAbsent: totals.totalAbsent
        }
      );


      const [updatedRows] = await connection.execute(
        `SELECT s.*, e.name as employeeName 
         FROM salaries s 
         JOIN employees e ON e.id = s.employee_id 
         WHERE s.employee_id = :employeeId AND s.month = :month AND s.year = :year
         LIMIT 1`,
        {
          employeeId: employee.id,
          month: payload.month,
          year: payload.year
        }
      );

      await writeAudit(connection, {
        module: 'salary',
        entityId: updatedRows[0].id,
        action: existing ? 'recalculate' : 'calculate',
        adminId,
        oldValue: existing,
        newValue: updatedRows[0]
      });

      salaries.push(updatedRows[0]);
    }

    return salaries;
  });
}

async function getPayslip(filters) {
  const rows = await query(
    `SELECT ${salarySelect}
     FROM salaries s
     JOIN employees e ON e.id = s.employee_id
     WHERE s.employee_id = :employeeId
       AND s.month = :month
       AND s.year = :year
     LIMIT 1`,
    {
      employeeId: filters.employeeId,
      month: filters.month,
      year: filters.year
    }
  );

  const payslip = rows[0];
  if (!payslip) {
    const error = new Error('Payslip not found.');
    error.status = 404;
    throw error;
  }

  return payslip;
}

async function renderPayslipPdf(payslip) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('Payslip', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Employee: ${payslip.employeeName} (${payslip.empId})`);
    doc.text(`Period: ${payslip.month}/${payslip.year}`);
    doc.text(`Base Salary: ${payslip.baseSalary}`);
    doc.text(`Total Present: ${payslip.totalPresent}`);
    doc.text(`Total Leaves: ${payslip.totalLeaves}`);
    doc.text(`Unpaid Leaves: ${payslip.unpaidLeaves}`);
    doc.text(`Deductions: ${payslip.deductions}`);
    doc.moveDown();
    doc.fontSize(14).text(`Final Salary: ${payslip.finalSalary}`);
    doc.text(`Status: ${payslip.status}`);
    doc.end();
  });
}

async function updateStatus(payload, adminId) {
  return transaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT * FROM salaries WHERE id = :salaryId LIMIT 1`,
      { salaryId: payload.salaryId }
    );
    const existing = rows[0];

    if (!existing) {
      const error = new Error('Salary record not found.');
      error.status = 404;
      throw error;
    }

    if (existing.status !== 'Processed' && payload.status === 'Paid') {
      const error = new Error('Only Processed salaries can be marked as Paid.');
      error.status = 400;
      throw error;
    }

    await connection.execute(
      `UPDATE salaries
       SET status = :status,
           processed_by_admin_id = :adminId
       WHERE id = :salaryId`,
      {
        salaryId: payload.salaryId,
        status: payload.status,
        adminId
      }
    );

    const [updatedRows] = await connection.execute(
      `SELECT s.*, e.name as employeeName 
       FROM salaries s 
       JOIN employees e ON e.id = s.employee_id 
       WHERE s.id = :salaryId LIMIT 1`,
      { salaryId: payload.salaryId }
    );

    await writeAudit(connection, {
      module: 'salary',
      entityId: payload.salaryId,
      action: 'status_update',
      adminId,
      oldValue: existing,
      newValue: updatedRows[0]
    });

    return updatedRows[0];
  });
}

async function listSalaries(filters) {
  const month = parseInt(filters.month) || (dayjs().month() + 1);
  const year = parseInt(filters.year) || dayjs().year();

  // 1. Get all active employees
  const employees = await query(
    `SELECT id, name AS employeeName, emp_id AS empId, base_salary AS baseSalary 
     FROM employees 
     WHERE status = 'Active' 
     ORDER BY name ASC`
  );

  const results = [];

  for (const emp of employees) {
    // 2. Check if salary is already processed
    const rows = await query(
      `SELECT ${salarySelect}
       FROM salaries s
       JOIN employees e ON e.id = s.employee_id
       WHERE s.employee_id = :employeeId AND s.month = :month AND s.year = :year
       LIMIT 1`,
      { employeeId: emp.id, month, year }
    );

    if (rows && rows.length > 0) {
      results.push(rows[0]);
    } else {
      // 3. Not processed yet - Calculate live totals
      const totals = await calculateAttendanceTotals(null, emp.id, year, month);

      // Calculate deductions: unpaidLeaves gets 100% cut per day
      const totalDays = daysInMonth(year, month);
      const perDaySalary = Number(emp.baseSalary) / totalDays;
      const totalDeductions = Math.round(totals.unpaidLeaves * perDaySalary);
      const finalSalary = Math.round(Number(emp.baseSalary) - totalDeductions);

      results.push({
        id: `temp-${emp.id}`,
        employeeId: emp.id,
        empId: emp.empId,
        employeeName: emp.employeeName,
        baseSalary: emp.baseSalary,
        month,
        year,
        totalPresent: totals.totalPresent,
        actualPresent: totals.actualPresent,
        totalLeaves: totals.totalLeaves,
        unpaidLeaves: totals.unpaidLeaves,
        totalWfh: totals.totalWfh,
        totalLate: totals.totalLate,
        totalHalfDays: totals.totalHalfDays,
        totalAbsent: totals.totalAbsent,
        deductions: totalDeductions,
        finalSalary: finalSalary,
        status: 'Pending'
      });
    }

  }

  // Filter by status if requested
  if (filters.status && filters.status !== 'All') {
    return results.filter(r => r.status === filters.status);
  }

  return results;
}


module.exports = {
  calculateSalary,
  getPayslip,
  listSalaries,
  renderPayslipPdf,
  updateStatus
};
