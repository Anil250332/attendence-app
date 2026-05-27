const dayjs = require('dayjs');
const bcrypt = require('bcryptjs');
const { query, transaction } = require('../config/db');
const { env } = require('../config/env');
const { buildWhere } = require('../utils/sql');

const { writeAudit } = require('./audit.service');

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
  is_paid_leave_eligible AS isPaidLeaveEligible,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

async function listEmployees(filters, currentUser) {
  const { where, params } = buildWhere({
    department: filters.department && {
      clause: 'department = :department',
      params: { department: filters.department }
    },
    status: filters.status && {
      clause: 'status = :status',
      params: { status: filters.status }
    },
    role: filters.role && {
      clause: 'role = :role',
      params: { role: filters.role }
    },
    managerId: filters.manager_id && {
      clause: 'manager_id = :managerId',
      params: { managerId: filters.manager_id }
    },
    search: filters.search && {
      clause: '(name LIKE :search OR emp_id LIKE :search OR department LIKE :search)',
      params: { search: `%${filters.search}%` }
    },
    // Add manager restriction if the user is a Manager
    manager_restriction: (currentUser?.isEmployee && currentUser?.role?.toLowerCase() === 'manager') ? {
      clause: 'manager_id = :currentUserId',
      params: { currentUserId: currentUser.id }
    } : null
  });

  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 10;
  const offset = (page - 1) * limit;

  const countResult = await query(
    `SELECT COUNT(*) as total FROM employees ${where}`,
    params
  );
  const total = countResult[0].total;

  const data = await query(
    `SELECT ${employeeSelect}
     FROM employees
     ${where}
     ORDER BY name ASC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit, offset }
  );

  // Add Paid Leave Balance - Simple: 1 paid leave per month for eligible employees
  const { query: dbQuery } = require('../config/db');
  const { monthBounds } = require('../utils/dates');
  const now = dayjs();
  const year = now.year();
  const month = now.month() + 1;
  const { startDate, endDate } = monthBounds(year, month);

  await Promise.all(data.map(async (emp) => {
    if (!emp.isPaidLeaveEligible) {
      emp.paidLeaveBalance = 0;
      return;
    }
    const leaveRows = await dbQuery(
      `SELECT COUNT(*) as leaveCount FROM attendance WHERE employee_id = :empId AND status = 'Leave' AND date BETWEEN :startDate AND :endDate`,
      { empId: emp.id, startDate, endDate }
    );
    const leavesTaken = Number(leaveRows[0]?.leaveCount || 0);
    emp.paidLeaveBalance = leavesTaken >= 1 ? 0 : 1;
  }));

  return { data, total, page, limit };
}

async function getEmployeeById(id) {
  const rows = await query(
    `SELECT ${employeeSelect}
     FROM employees
     WHERE id = :id
     LIMIT 1`,
    { id }
  );

  if (rows[0]) {
    const { query: dbQuery } = require('../config/db');
    const { monthBounds } = require('../utils/dates');
    const now = dayjs();
    const { startDate, endDate } = monthBounds(now.year(), now.month() + 1);
    if (!rows[0].isPaidLeaveEligible) {
      rows[0].paidLeaveBalance = 0;
    } else {
      const leaveRows = await dbQuery(
        `SELECT COUNT(*) as leaveCount FROM attendance WHERE employee_id = :empId AND status = 'Leave' AND date BETWEEN :startDate AND :endDate`,
        { empId: rows[0].id, startDate, endDate }
      );
      const leavesTaken = Number(leaveRows[0]?.leaveCount || 0);
      rows[0].paidLeaveBalance = leavesTaken >= 1 ? 0 : 1;
    }
  }

  return rows[0] || null;
}

async function getSubordinates(managerId) {
  return query(
    `SELECT ${employeeSelect}
     FROM employees
     WHERE manager_id = :managerId`,
    { managerId }
  );
}

async function createEmployee(payload, adminId) {
  if (payload.role === 'Manager' && payload.managerId) {
    const err = new Error('A manager cannot have a reporting manager.');
    err.status = 400;
    throw err;
  }

  return transaction(async (connection) => {
    const passwordHash = await bcrypt.hash(payload.password, env.bcryptRounds);

    try {
      const [result] = await connection.execute(
        `INSERT INTO employees
         (emp_id, name, email, phone, password_hash, department, role, manager_id, joining_date, dob, base_salary, status, is_paid_leave_eligible)
         VALUES
         (:empId, :name, :email, :phone, :passwordHash, :department, :role, :managerId, :joiningDate, :dob, :baseSalary, :status, :isPaidLeaveEligible)`,
        {
          empId: payload.empId,
          name: payload.name,
          email: payload.email,
          phone: payload.phone || null,
          passwordHash,
          department: payload.department,
          role: payload.role,
          managerId: payload.managerId || null,
          joiningDate: payload.joiningDate,
          dob: payload.dob || null,
          baseSalary: payload.baseSalary || 0,
          status: payload.status || 'Active',
          isPaidLeaveEligible: payload.isPaidLeaveEligible !== undefined ? payload.isPaidLeaveEligible : 1
        }
      );

      const newId = result.insertId;

      // If subordinates are provided, assign them to this manager
      if (Array.isArray(payload.subordinateIds) && payload.subordinateIds.length > 0) {
        const subParams = {};
        const placeholders = payload.subordinateIds.map((subId, index) => {
          const key = `subId${index}`;
          subParams[key] = subId;
          return `:${key}`;
        }).join(',');

        await connection.execute(
          `UPDATE employees SET manager_id = :managerId WHERE id IN (${placeholders})`,
          { ...subParams, managerId: newId }
        );
      }

      const [rows] = await connection.execute(
        `SELECT ${employeeSelect} FROM employees WHERE id = :id LIMIT 1`,
        { id: newId }
      );

      await writeAudit(connection, {
        module: 'employee',
        entityId: newId,
        action: 'create',
        adminId,
        newValue: rows[0]
      });

      return rows[0];
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        const err = new Error('Employee ID or email already exists.');
        err.status = 409;
        throw err;
      }
      throw error;
    }
  });
}

async function updateEmployee(id, payload, adminId) {
  return transaction(async (connection) => {
    const existing = await getEmployeeById(id);
    if (!existing) {
      const error = new Error('Employee not found.');
      error.status = 404;
      throw error;
    }

    const updates = {
      empId: payload.empId ?? existing.empId,
      name: payload.name ?? existing.name,
      email: payload.email ?? existing.email,
      phone: payload.phone ?? existing.phone,
      department: payload.department ?? existing.department,
      role: payload.role ?? existing.role,
      managerId: payload.managerId ?? existing.managerId,
      joiningDate: payload.joiningDate ?? existing.joiningDate,
      dob: payload.dob ?? existing.dob,
      baseSalary: payload.baseSalary ?? existing.baseSalary,
      status: payload.status ?? existing.status,
      isPaidLeaveEligible: payload.isPaidLeaveEligible !== undefined ? payload.isPaidLeaveEligible : existing.isPaidLeaveEligible
    };

    if (updates.role === 'Manager' && updates.managerId !== null && updates.managerId !== undefined) {
      const error = new Error('A manager cannot have a reporting manager.');
      error.status = 400;
      throw error;
    }

    try {
      await connection.execute(
        `UPDATE employees
         SET emp_id = :empId,
             name = :name,
             email = :email,
             phone = :phone,
             department = :department,
             role = :role,
             manager_id = :managerId,
             joining_date = :joiningDate,
             dob = :dob,
             base_salary = :baseSalary,
             status = :status,
             is_paid_leave_eligible = :isPaidLeaveEligible
         WHERE id = :id`,
        { ...updates, id }
      );

      // Handle subordinates if provided
      if (Array.isArray(payload.subordinateIds)) {
        // 1. Reset everyone who currently reports to this employee
        await connection.execute(
          `UPDATE employees SET manager_id = NULL WHERE manager_id = :id`,
          { id }
        );

        // 2. Assign new subordinates
        if (payload.subordinateIds.length > 0) {
          const subParams = {};
          const placeholders = payload.subordinateIds.map((subId, index) => {
            const key = `subId${index}`;
            subParams[key] = subId;
            return `:${key}`;
          }).join(',');

          await connection.execute(
            `UPDATE employees SET manager_id = :id WHERE id IN (${placeholders})`,
            { ...subParams, id }
          );
        }
      }

      const [rows] = await connection.execute(
        `SELECT ${employeeSelect} FROM employees WHERE id = :id LIMIT 1`,
        { id }
      );

      await writeAudit(connection, {
        module: 'employee',
        entityId: id,
        action: 'update',
        adminId,
        oldValue: existing,
        newValue: rows[0]
      });

      return rows[0];
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        const err = new Error('Email already exists.');
        err.status = 409;
        throw err;
      }
      throw error;
    }
  });
}

async function toggleEmployeeStatus(id, adminId) {
  return transaction(async (connection) => {
    const employee = await getEmployeeById(id);
    if (!employee) {
      const error = new Error('Employee not found.');
      error.status = 404;
      throw error;
    }

    const newStatus = employee.status === 'Active' ? 'Inactive' : 'Active';

    await connection.execute(
      `UPDATE employees SET status = :status WHERE id = :id`,
      { status: newStatus, id }
    );

    const [updated] = await connection.execute(
      `SELECT ${employeeSelect} FROM employees WHERE id = :id LIMIT 1`,
      { id }
    );

    await writeAudit(connection, {
      module: 'employee',
      entityId: id,
      action: 'toggle_status',
      adminId,
      oldValue: employee,
      newValue: updated[0]
    });

    return updated[0];
  });
}

async function deactivateEmployee(id, adminId) {
  return transaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT ${employeeSelect} FROM employees WHERE id = :id LIMIT 1`,
      { id }
    );

    if (!rows[0]) {
      const error = new Error('Employee not found.');
      error.status = 404;
      throw error;
    }

    await connection.execute(
      `UPDATE employees SET status = 'Inactive' WHERE id = :id`,
      { id }
    );

    const [updated] = await connection.execute(
      `SELECT ${employeeSelect} FROM employees WHERE id = :id LIMIT 1`,
      { id }
    );

    await writeAudit(connection, {
      module: 'employee',
      entityId: id,
      action: 'deactivate',
      adminId,
      oldValue: rows[0],
      newValue: updated[0]
    });

    return updated[0];
  });
}

module.exports = {
  createEmployee,
  deactivateEmployee,
  getEmployeeById,
  listEmployees,
  updateEmployee,
  toggleEmployeeStatus,
  getSubordinates
};
