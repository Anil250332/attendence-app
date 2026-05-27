const { query } = require('../config/db');

async function getAttendanceStats(params) {
  const { days, startDate, endDate } = params;
  
  if (startDate && endDate) {
    return query(
      `SELECT date, 
              COUNT(CASE WHEN status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) as present,
              COUNT(CASE WHEN status = 'Absent' THEN 1 END) as absent,
              COUNT(CASE WHEN status = 'Leave' THEN 1 END) as on_leave
       FROM attendance
       WHERE date BETWEEN :startDate AND :endDate
       GROUP BY date
       ORDER BY date ASC`,
      { startDate, endDate }
    );
  }

  return query(
    `SELECT date, 
            COUNT(CASE WHEN status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) as present,
            COUNT(CASE WHEN status = 'Absent' THEN 1 END) as absent,
            COUNT(CASE WHEN status = 'Leave' THEN 1 END) as on_leave
     FROM attendance
     WHERE date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     GROUP BY date
     ORDER BY date ASC`,
    { days: days || 30 }
  );
}

async function getLeaveDistribution(params) {
  const { days, startDate, endDate } = params;
  
  if (startDate && endDate) {
    return query(
      `SELECT type, COUNT(*) as count
       FROM leave_requests
       WHERE admin_status = 'Approved' 
       AND start_date BETWEEN :startDate AND :endDate
       GROUP BY type`,
      { startDate, endDate }
    );
  }

  return query(
    `SELECT type, COUNT(*) as count
     FROM leave_requests
     WHERE admin_status = 'Approved'
     AND start_date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     GROUP BY type`,
    { days: days || 30 }
  );
}

async function getSalaryStats() {
  return query(
    `SELECT month, year, SUM(final_salary) as total_payout
     FROM salaries
     WHERE status = 'Paid'
     GROUP BY year, month
     ORDER BY year DESC, month DESC
     LIMIT 12`
  );
}

async function getManagerStats(managerId) {
  // 1. Today's attendance for subordinates
  const todayStats = await query(
    `SELECT 
        COUNT(CASE WHEN a.status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) as present,
        COUNT(CASE WHEN a.status = 'Absent' THEN 1 END) as absent
     FROM employees e
     LEFT JOIN attendance a ON e.id = a.employee_id AND a.date = CURDATE()
     WHERE e.manager_id = :managerId`,
    { managerId }
  );

  // 2. Pending leaves for subordinates (waiting for manager's approval)
  const pendingLeaves = await query(
    `SELECT COUNT(*) as count
     FROM leave_requests lr
     JOIN employees e ON lr.employee_id = e.id
     WHERE e.manager_id = :managerId AND lr.manager_status = 'Pending'`,
    { managerId }
  );

  // 3. Manager's personal monthly attendance percentage
  const personalProgress = await query(
    `SELECT 
        (COUNT(CASE WHEN status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) * 100 / 
         NULLIF(COUNT(*), 0)) as percentage
     FROM attendance
     WHERE employee_id = :managerId 
     AND MONTH(date) = MONTH(CURDATE()) 
     AND YEAR(date) = YEAR(CURDATE())`,
    { managerId }
  );

  return {
    today: todayStats[0] || { present: 0, absent: 0 },
    pendingLeaves: pendingLeaves[0]?.count || 0,
    personalProgress: Math.round(personalProgress[0]?.percentage || 0)
  };
}

async function getGlobalStats(managerId, date) {
  // 1. Today's attendance for all employees
  const todayStats = await query(
    `SELECT 
        COUNT(CASE WHEN status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) as present,
        COUNT(CASE WHEN status = 'Absent' THEN 1 END) as absent
     FROM attendance
     WHERE date = :date`,
    { date }
  );

  // 2. Total pending leaves (waiting for any approval)
  const pendingLeaves = await query(
    `SELECT COUNT(*) as count
     FROM leave_requests
     WHERE admin_status = 'Pending'`
  );

  // 3. Personal monthly attendance percentage
  const personalProgress = await query(
    `SELECT 
        (COUNT(CASE WHEN status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) * 100 / 
         NULLIF(COUNT(*), 0)) as percentage
     FROM attendance
     WHERE employee_id = :managerId 
     AND MONTH(date) = MONTH(:date) 
     AND YEAR(date) = YEAR(:date)`,
    { managerId, date }
  );

  // 4. Total active employees
  const activeEmployees = await query(
    `SELECT COUNT(*) as count FROM employees WHERE status = 'Active'`
  );

  return {
    today: todayStats[0] || { present: 0, absent: 0 },
    pendingLeaves: pendingLeaves[0]?.count || 0,
    personalProgress: Math.round(personalProgress[0]?.percentage || 0),
    activeEmployees: activeEmployees[0]?.count || 0
  };
}

async function getTopLateComers(params) {
  const { days, startDate, endDate } = params;
  if (startDate && endDate) {
    return query(
      `SELECT e.name, e.emp_id as empId, COUNT(*) as count
       FROM attendance a
       JOIN employees e ON e.id = a.employee_id
       WHERE a.status = 'Late' AND a.date BETWEEN :startDate AND :endDate
       GROUP BY e.id, e.name, e.emp_id
       ORDER BY count DESC
       LIMIT 5`,
      { startDate, endDate }
    );
  }
  return query(
    `SELECT e.name, e.emp_id as empId, COUNT(*) as count
     FROM attendance a
     JOIN employees e ON e.id = a.employee_id
     WHERE a.status = 'Late' AND a.date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     GROUP BY e.id, e.name, e.emp_id
     ORDER BY count DESC
     LIMIT 5`,
    { days: days || 30 }
  );
}

async function getTopAbsenteeism(params) {
  const { days, startDate, endDate } = params;
  if (startDate && endDate) {
    return query(
      `SELECT e.name, e.emp_id as empId, COUNT(*) as count
       FROM attendance a
       JOIN employees e ON e.id = a.employee_id
       WHERE a.status = 'Absent' AND a.date BETWEEN :startDate AND :endDate
       GROUP BY e.id, e.name, e.emp_id
       ORDER BY count DESC
       LIMIT 5`,
      { startDate, endDate }
    );
  }
  return query(
    `SELECT e.name, e.emp_id as empId, COUNT(*) as count
     FROM attendance a
     JOIN employees e ON e.id = a.employee_id
     WHERE a.status = 'Absent' AND a.date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     GROUP BY e.id, e.name, e.emp_id
     ORDER BY count DESC
     LIMIT 5`,
    { days: days || 30 }
  );
}

async function getDeptAttendanceStats(params) {
  const { days, startDate, endDate } = params;
  if (startDate && endDate) {
    return query(
      `SELECT e.department, 
              COUNT(CASE WHEN a.status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) as present,
              COUNT(CASE WHEN a.status = 'Absent' THEN 1 END) as absent
       FROM employees e
       LEFT JOIN attendance a ON e.id = a.employee_id AND a.date BETWEEN :startDate AND :endDate
       WHERE e.department IS NOT NULL
       GROUP BY e.department`,
      { startDate, endDate }
    );
  }
  return query(
    `SELECT e.department, 
            COUNT(CASE WHEN a.status IN ('Present', 'Late', 'WFH', 'HalfDay') THEN 1 END) as present,
            COUNT(CASE WHEN a.status = 'Absent' THEN 1 END) as absent
     FROM employees e
     LEFT JOIN attendance a ON e.id = a.employee_id AND a.date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     WHERE e.department IS NOT NULL
     GROUP BY e.department`,
    { days: days || 30 }
  );
}

async function getDeptSalaryStats() {
  return query(
    `SELECT e.department, SUM(s.final_salary) as total_payout
     FROM employees e
     JOIN salaries s ON e.id = s.employee_id
     WHERE s.status = 'Paid' AND s.month = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
     GROUP BY e.department`
  );
}

async function getAuditSummary() {
  return query(
    `SELECT module, COUNT(*) as count
     FROM audit_logs
     WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
     GROUP BY module`
  );
}

async function getPendingWorkStats(params) {
  const { days, startDate, endDate } = params;
  if (startDate && endDate) {
    return query(
      `SELECT e.name, e.emp_id as empId, COUNT(*) as count
       FROM daily_reports dr
       JOIN employees e ON e.id = dr.employee_id
       WHERE dr.pending_work != '' AND dr.pending_work IS NOT NULL AND dr.pending_work != 'None' AND dr.pending_work != 'none'
         AND dr.report_date BETWEEN :startDate AND :endDate
       GROUP BY e.id, e.name, e.emp_id
       ORDER BY count DESC
       LIMIT 5`,
      { startDate, endDate }
    );
  }
  return query(
    `SELECT e.name, e.emp_id as empId, COUNT(*) as count
     FROM daily_reports dr
     JOIN employees e ON e.id = dr.employee_id
     WHERE dr.pending_work != '' AND dr.pending_work IS NOT NULL AND dr.pending_work != 'None' AND dr.pending_work != 'none'
       AND dr.report_date >= DATE_SUB(CURDATE(), INTERVAL :days DAY)
     GROUP BY e.id, e.name, e.emp_id
     ORDER BY count DESC
     LIMIT 5`,
    { days: days || 30 }
  );
}

module.exports = {
  getAttendanceStats,
  getLeaveDistribution,
  getSalaryStats,
  getManagerStats,
  getGlobalStats,
  getTopLateComers,
  getTopAbsenteeism,
  getDeptAttendanceStats,
  getDeptSalaryStats,
  getAuditSummary,
  getPendingWorkStats
};
