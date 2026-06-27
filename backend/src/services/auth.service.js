const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { query, transaction } = require('../config/db');
const { env } = require('../config/env');
const { writeAudit } = require('./audit.service');
const { 
  findUserByEmail, 
  saveOTP, 
  verifyOTP, 
  deleteOTP, 
  updatePassword 
} = require('../repositories/auth.repository');

async function loginAdmin(email, password, system = 'mobile') {
  // 1. Try to find in admins table
  let user = await query(
    `SELECT id, name, email, password_hash, role, permissions, status
     FROM admins
     WHERE email = :email
     LIMIT 1`,
    { email }
  );

  let isEmployee = false;

  // 2. If not found in admins, try employees table (for Mobile App access)
  if (user.length === 0) {
    // If trying to login to Admin Panel, block employee accounts
    if (system === 'admin') {
      const error = new Error('You do not have administrative access to the Admin Panel.');
      error.status = 403;
      throw error;
    }

    user = await query(
      `SELECT id, name, email, password_hash, role, manager_id, status
       FROM employees
       WHERE email = :email
       LIMIT 1`,
      { email }
    );
    isEmployee = true;
  } else {
    // User found in admins table — block them from mobile app
    if (system === 'mobile') {
      const error = new Error('Admin accounts cannot access the mobile app. Please use the Admin Panel.');
      error.status = 403;
      throw error;
    }
  }

  const foundUser = user[0];
  if (!foundUser) {
    const error = new Error('Invalid email or password');
    error.status = 401;
    throw error;
  }

  if (foundUser.status === 'Inactive') {
    const error = new Error('Your account is inactive, please contact Admin.');
    error.status = 403;
    throw error;
  }

  const passwordMatches = await bcrypt.compare(password, foundUser.password_hash);
  if (!passwordMatches) {
    const error = new Error('Invalid email or password');
    error.status = 401;
    throw error;
  }

  // Define permissions for employees vs admins
  let effectiveRole = foundUser.role;
  let permissions = [];

  if (isEmployee) {
    // Basic permissions for mobile app users
    if (foundUser.role && foundUser.role.toLowerCase() === 'manager') {
      permissions = ['employees', 'attendance', 'leaves', 'reports'];
    } else {
      permissions = ['attendance', 'leaves', 'reports']; // Everyone gets reports now for simplicity if they want
    }
  } else {
    // Use permissions from DB for actual Admins
    try {
      permissions = Array.isArray(foundUser.permissions)
        ? foundUser.permissions
        : JSON.parse(foundUser.permissions || '[]');
    } catch (e) {
      permissions = [];
    }

    // Default for Super Admin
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
      status: foundUser.status,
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

async function sendOTPEmail(email, otp) {
  if (!env.smtp.user || !env.smtp.pass) {
    console.log('SMTP credentials not configured. OTP for', email, 'is:', otp);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass
    }
  });

  const mailOptions = {
    from: env.smtp.from,
    to: email,
    subject: 'Password Reset OTP - Attendance App',
    text: `Your OTP for password reset is: ${otp}. It will expire in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #61005A; text-align: center;">Attendance App</h2>
        <p>Hello,</p>
        <p>You requested to reset your password. Please use the following One-Time Password (OTP) to proceed:</p>
        <div style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #61005A; border-radius: 5px; margin: 20px 0;">
          ${otp}
        </div>
        <p>This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
        <p>Regards,<br>Team Attendance App</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
}

async function requestPasswordReset(email) {
  const user = await findUserByEmail(email);
  if (!user) {
    const error = new Error('No user found with this email address.');
    error.status = 404;
    throw error;
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

  await saveOTP(email, otp, expiresAt);
  await sendOTPEmail(email, otp);

  return { email };
}

async function resetUserPassword(email, otp, newPassword) {
  const isValid = await verifyOTP(email, otp);
  if (!isValid) {
    const error = new Error('Invalid or expired OTP.');
    error.status = 400;
    throw error;
  }

  const user = await findUserByEmail(email);
  if (!user) {
    const error = new Error('User account not found.');
    error.status = 404;
    throw error;
  }

  const salt = await bcrypt.genSalt(env.bcryptRounds);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  await updatePassword(email, user.userType, passwordHash);
  await deleteOTP(email);

  return { success: true };
}

module.exports = { 
  loginAdmin, 
  logoutAdmin,
  requestPasswordReset,
  resetUserPassword
};
