const { query } = require('../config/db');

async function listLogs(filters) {
  const params = {};
  const clauses = [];

  if (filters.module) {
    clauses.push('al.module = :module');
    params.module = filters.module;
  }

  if (filters.adminId) {
    clauses.push('al.admin_id = :adminId');
    params.adminId = filters.adminId;
  }

  if (filters.employeeId) {
    clauses.push('al.employee_id = :employeeId');
    params.employeeId = filters.employeeId;
  }

  if (filters.search) {
    clauses.push('(al.action LIKE :search OR al.module LIKE :search)');
    params.search = `%${filters.search}%`;
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return query(
    `SELECT 
        al.*, 
        COALESCE(a.name, e.name) AS userName,
        COALESCE(a.role, e.role) AS userRole,
        COALESCE(e.emp_id, 'ADMIN') AS userEmpId,
        e.department AS userDepartment
     FROM audit_logs al
     LEFT JOIN admins a ON a.id = al.admin_id
     LEFT JOIN employees e ON e.id = al.employee_id
     ${where}
     ORDER BY al.created_at DESC
     LIMIT :limit OFFSET :offset`,
    { 
      ...params, 
      limit: parseInt(filters.limit) || 10, 
      offset: parseInt(filters.offset) || 0 
    }
  );
}

async function countLogs(filters) {
  const params = {};
  const clauses = [];

  if (filters.module) {
    clauses.push('module = :module');
    params.module = filters.module;
  }

  if (filters.adminId) {
    clauses.push('admin_id = :adminId');
    params.adminId = filters.adminId;
  }

  if (filters.employeeId) {
    clauses.push('employee_id = :employeeId');
    params.employeeId = filters.employeeId;
  }

  if (filters.search) {
    clauses.push('(action LIKE :search OR module LIKE :search)');
    params.search = `%${filters.search}%`;
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const [rows] = await query(
    `SELECT COUNT(*) as total FROM audit_logs ${where}`,
    params
  );
  return rows.total;
}

module.exports = {
  listLogs,
  countLogs
};
