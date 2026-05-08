const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query, transaction } = require('../config/db');
const { env } = require('../config/env');
const { writeAudit } = require('./audit.service');

async function loginAdmin(email, password) {
  // 1. Try to find in admins table
  let user = await query(
    `SELECT id, name, email, password_hash, role, permissions, status
     FROM admins
     WHERE email = :email
     LIMIT 1`,
    { email }
  );

  let isEmployee = false;

  // 2. If not found in admins, try employees table
  if (user.length === 0) {
    user = await query(
      `SELECT id, name, email, password_hash, role, manager_id, status
       FROM employees
       WHERE email = :email
       LIMIT 1`,
      { email }
    );
    isEmployee = true;
  }

  const foundUser = user[0];
  if (!foundUser) {
    const error = new Error('Invalid email or password');
    error.status = 401;
    throw error;
  }

  if (foundUser.status === 'Inactive') {
    const error = new Error('You are inactive, please contact HR.');
    error.status = 403;
    throw error;
  }

  const passwordMatches = await bcrypt.compare(password, foundUser.password_hash);
  if (!passwordMatches) {
    const error = new Error('Invalid email or password');
    error.status = 401;
    throw error;
  }

  // Define permissions for employees based on their manager status
  let permissions = [];
  let effectiveRole = foundUser.role;

  if (isEmployee) {
    // ONLY give manager permissions if their role is explicitly 'Manager'
    if (foundUser.role === 'Manager') {
      permissions = ['employees', 'attendance', 'leaves', 'reports'];
      effectiveRole = 'Manager';
    } else {
      // Basic employee permissions
      permissions = ['attendance', 'leaves'];
      effectiveRole = 'Employee';
    }
  } else {
    // For Admins (Super Admin, Manager, HR Admin, Finance Admin), use permissions from DB
    effectiveRole = foundUser.role;
    try {
      permissions = Array.isArray(foundUser.permissions)
        ? foundUser.permissions
        : JSON.parse(foundUser.permissions || '[]');
    } catch (e) {
      permissions = [];
    }

    // Fallback/Default for Super Admin if DB is empty for some reason
    if (effectiveRole === 'Super Admin' && permissions.length === 0) {
      permissions = ['employees', 'attendance', 'leaves', 'salary', 'admins', 'reports', 'audit', 'settings'];
    }
  }
      
    // Try to find matching employee record for extra details
    const empRecord = await query(
      `SELECT phone, department, role as empRole, joining_date as joiningDate, dob
       FROM employees 
       WHERE email = :email LIMIT 1`,
      { email }
    );
    
    if (empRecord.length > 0) {
      foundUser.phone = empRecord[0].phone;
      foundUser.department = empRecord[0].department;
      foundUser.joiningDate = empRecord[0].joiningDate;
      foundUser.location = 'Office'; 
    }

  const token = jwt.sign(
    {
      id: foundUser.id,
      role: effectiveRole,
      permissions,
      isEmployee
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  await transaction(async (connection) => {
    await writeAudit(connection, {
      module: 'auth',
      entityId: foundUser.id,
      action: 'login',
      adminId: !isEmployee ? foundUser.id : null,
      employeeId: isEmployee ? foundUser.id : null,
      newValue: { email: foundUser.email, role: effectiveRole, ip: 'N/A' }
    });
  });

  return {
    token,
    user: {
      id: foundUser.id,
      name: foundUser.name,
      email: foundUser.email,
      role: effectiveRole,
      permissions,
      isEmployee,
      phone: foundUser.phone,
      department: foundUser.department,
      location: foundUser.location,
      joiningDate: foundUser.joiningDate
    }
  };
}

async function logoutAdmin(userId, isEmployee) {
  await transaction(async (connection) => {
    await writeAudit(connection, {
      module: 'auth',
      entityId: userId,
      action: 'logout',
      adminId: !isEmployee ? userId : null,
      employeeId: isEmployee ? userId : null,
      newValue: { timestamp: new Date() }
    });
  });
}

module.exports = { loginAdmin, logoutAdmin };
