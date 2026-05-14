const { query } = require('../config/db');

const employeeSelect = `
  id,
  emp_id AS empId,
  name,
  email,
  phone,
  department,
  role,
  manager_id AS managerId,
  joining_date AS joiningDate,
  dob,
  base_salary AS baseSalary,
  status,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

async function getProfile(employeeId) {
  const rows = await query(
    `SELECT ${employeeSelect}
     FROM employees
     WHERE id = :employeeId
     LIMIT 1`,
    { employeeId }
  );
  return rows[0] || null;
}

async function getAttendanceHistory(employeeId, limit = 30) {
  return query(
    `SELECT id, date, check_in AS checkIn, check_out AS checkOut, status, 
            is_manual_entry AS isManualEntry, manual_entry_reason AS manualEntryReason
     FROM attendance
     WHERE employee_id = :employeeId
     ORDER BY date DESC, id DESC
     LIMIT :limit`,
    { employeeId, limit }
  );
}

async function getLeaveRequests(employeeId) {
  return query(
    `SELECT lr.id, lr.type, lr.start_date AS startDate, lr.end_date AS endDate, 
            lr.total_days AS totalDays, lr.reason, lr.manager_status AS managerStatus, 
            lr.admin_status AS adminStatus, lr.rejection_reason AS rejectionReason, 
            lr.created_at AS createdAt, lr.updated_at AS updatedAt,
            m.name AS managerName
     FROM leave_requests lr
     JOIN employees e ON e.id = lr.employee_id
     LEFT JOIN employees m ON m.id = e.manager_id
     WHERE lr.employee_id = :employeeId
     ORDER BY lr.created_at DESC`,
    { employeeId }
  );
}

async function getSalaryHistory(employeeId) {
  return query(
    `SELECT id, month, year, base_salary AS baseSalary, 
            total_present AS totalPresent, total_leaves AS totalLeaves, 
            unpaid_leaves AS unpaidLeaves, deductions, final_salary AS finalSalary, 
            adjustment_review AS adjustmentReview, adjustment_amount AS adjustmentAmount,
            status, created_at AS createdAt
     FROM salaries
     WHERE employee_id = :employeeId
     ORDER BY year DESC, month DESC`,
    { employeeId }
  );
}

async function updatePassword(employeeId, passwordHash) {
  return query(
    `UPDATE employees SET password_hash = :passwordHash WHERE id = :employeeId`,
    { employeeId, passwordHash }
  );
}

async function markAttendance(payload) {
  return query(
    `INSERT INTO attendance (employee_id, date, check_in, check_out, status, latitude, longitude, selfie_url)
     VALUES (:employeeId, :date, :checkIn, :checkOut, :status, :latitude, :longitude, :selfieUrl)
     ON DUPLICATE KEY UPDATE 
       check_out = IF(VALUES(check_out) IS NOT NULL, VALUES(check_out), check_out),
       status = IF(VALUES(status) = 'Present' AND status = 'Absent', 'Present', status)`,
    payload
  );
}

async function createLeaveRequest(payload) {
  return query(
    `INSERT INTO leave_requests (employee_id, type, start_date, end_date, total_days, reason, manager_status, admin_status)
     VALUES (:employeeId, :type, :startDate, :endDate, :totalDays, :reason, 'Pending', 'Pending')`,
    payload
  );
}

async function getPasswordHash(employeeId) {
  const rows = await query(
    `SELECT password_hash FROM employees WHERE id = :employeeId LIMIT 1`,
    { employeeId }
  );
  return rows[0]?.password_hash || null;
}

module.exports = {
  getProfile,
  getAttendanceHistory,
  getLeaveRequests,
  getSalaryHistory,
  updatePassword,
  markAttendance,
  createLeaveRequest,
  getPasswordHash
};
