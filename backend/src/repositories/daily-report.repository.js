const { query } = require('../config/db');

const reportSelect = `
  dr.id,
  dr.employee_id AS employeeId,
  e.emp_id AS empId,
  e.name AS employeeName,
  e.department,
  e.role,
  dr.manager_id AS managerId,
  m.name AS managerName,
  dr.report_date AS reportDate,
  dr.assigned_task AS assignedTask,
  dr.completed_work AS completedWork,
  dr.pending_work AS pendingWork,
  dr.status,
  dr.seen_at AS seenAt,
  dr.seen_by_manager_id AS seenByManagerId,
  dr.submitted_at AS submittedAt,
  dr.updated_at AS updatedAt
`;

async function findByEmployeeAndDate(employeeId, date) {
  const rows = await query(
    `SELECT ${reportSelect}
     FROM daily_reports dr
     JOIN employees e ON e.id = dr.employee_id
     LEFT JOIN employees m ON m.id = dr.manager_id
     WHERE dr.employee_id = :employeeId
       AND dr.report_date = :date
     LIMIT 1`,
    { employeeId, date }
  );
  return rows[0] || null;
}

async function findById(id) {
  const rows = await query(
    `SELECT ${reportSelect}
     FROM daily_reports dr
     JOIN employees e ON e.id = dr.employee_id
     LEFT JOIN employees m ON m.id = dr.manager_id
     WHERE dr.id = :id
     LIMIT 1`,
    { id }
  );
  return rows[0] || null;
}

async function findAll(filters) {
  const page = parseInt(filters.page) || 1;
  const limit = Math.min(parseInt(filters.limit) || 20, 100);
  const offset = (page - 1) * limit;
  const params = {};
  const clauses = [];

  if (filters.employeeId) {
    clauses.push('dr.employee_id = :employeeId');
    params.employeeId = filters.employeeId;
  }
  if (filters.managerId) {
    clauses.push('dr.manager_id = :managerId');
    params.managerId = filters.managerId;
  }
  if (filters.date) {
    clauses.push('dr.report_date = :date');
    params.date = filters.date;
  }
  if (filters.from) {
    clauses.push('dr.report_date >= :from');
    params.from = filters.from;
  }
  if (filters.to) {
    clauses.push('dr.report_date <= :to');
    params.to = filters.to;
  }
  if (filters.status) {
    clauses.push('dr.status = :status');
    params.status = filters.status;
  }
  if (filters.department) {
    clauses.push('e.department = :department');
    params.department = filters.department;
  }
  if (filters.search) {
    clauses.push('(e.name LIKE :search OR e.emp_id LIKE :search OR e.department LIKE :search)');
    params.search = `%${filters.search}%`;
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const data = await query(
    `SELECT ${reportSelect}
     FROM daily_reports dr
     JOIN employees e ON e.id = dr.employee_id
     LEFT JOIN employees m ON m.id = dr.manager_id
     ${where}
     ORDER BY dr.report_date DESC, dr.updated_at DESC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset }
  );

  const [count] = await query(
    `SELECT COUNT(*) AS total
     FROM daily_reports dr
     JOIN employees e ON e.id = dr.employee_id
     ${where}`,
    params
  );

  return {
    data,
    total: Number(count?.total || 0)
  };
}

async function findManagerTeamReports(managerId, filters) {
  const page = parseInt(filters.page) || 1;
  const limit = Math.min(parseInt(filters.limit) || 20, 100);
  const offset = (page - 1) * limit;
  const params = { managerId };
  const clauses = ['dr.manager_id = :managerId'];

  if (filters.date) {
    clauses.push('dr.report_date = :date');
    params.date = filters.date;
  }
  if (filters.employeeId) {
    clauses.push('dr.employee_id = :employeeId');
    params.employeeId = filters.employeeId;
  }
  if (filters.status) {
    clauses.push('dr.status = :status');
    params.status = filters.status;
  }
  if (filters.search) {
    clauses.push('(e.name LIKE :search OR e.emp_id LIKE :search)');
    params.search = `%${filters.search}%`;
  }

  const where = `WHERE ${clauses.join(' AND ')}`;
  const data = await query(
    `SELECT ${reportSelect}
     FROM daily_reports dr
     JOIN employees e ON e.id = dr.employee_id
     LEFT JOIN employees m ON m.id = dr.manager_id
     ${where}
     ORDER BY CASE WHEN dr.status = 'Submitted' THEN 0 ELSE 1 END,
              dr.updated_at DESC,
              dr.report_date DESC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset }
  );

  const [count] = await query(
    `SELECT COUNT(*) AS total
     FROM daily_reports dr
     JOIN employees e ON e.id = dr.employee_id
     ${where}`,
    params
  );

  return {
    data,
    total: Number(count?.total || 0)
  };
}

async function findManagerTodayTeam(managerId, date, currentTimestamp) {
  return query(
    `SELECT
       e.id AS employeeId,
       e.emp_id AS empId,
       e.name AS employeeName,
       e.department,
       e.role,
       dr.id AS reportId,
       dr.status,
       dr.assigned_task AS assignedTask,
       dr.updated_at AS updatedAt,
       dro.enabled_until AS enabledUntil
     FROM employees e
     LEFT JOIN daily_reports dr
       ON dr.employee_id = e.id
      AND dr.report_date = :date
     LEFT JOIN daily_report_overrides dro
       ON dro.employee_id = e.id
      AND dro.report_date = :date
      AND dro.enabled_until >= :currentTimestamp
     WHERE e.manager_id = :managerId
       AND e.status = 'Active'
     ORDER BY CASE WHEN dr.id IS NULL THEN 0 ELSE 1 END,
              dr.updated_at DESC,
              e.name ASC`,
    { managerId, date, currentTimestamp }
  );
}

async function getActiveOverride(employeeId, date, currentTimestamp) {
  const rows = await query(
    `SELECT id, employee_id AS employeeId, manager_id AS managerId,
            report_date AS reportDate, enabled_until AS enabledUntil, reason, created_at AS createdAt
     FROM daily_report_overrides
     WHERE employee_id = :employeeId
       AND report_date = :date
       AND enabled_until >= :currentTimestamp
     LIMIT 1`,
    { employeeId, date, currentTimestamp }
  );
  return rows[0] || null;
}

module.exports = {
  findByEmployeeAndDate,
  findById,
  findAll,
  findManagerTeamReports,
  findManagerTodayTeam,
  getActiveOverride
};
