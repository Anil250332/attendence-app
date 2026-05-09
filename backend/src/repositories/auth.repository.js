const { query } = require('../config/db');

async function findUserByEmail(email) {
  // Check in admins table
  const admin = await query(
    `SELECT id, name, email, 'admin' as userType 
     FROM admins 
     WHERE email = :email LIMIT 1`,
    { email }
  );
  if (admin.length > 0) return admin[0];

  // Check in employees table
  const employee = await query(
    `SELECT id, name, email, 'employee' as userType 
     FROM employees 
     WHERE email = :email LIMIT 1`,
    { email }
  );
  if (employee.length > 0) return employee[0];

  return null;
}

async function saveOTP(email, otp, expiresAt) {
  // Use a table named password_resets or similar. 
  // We'll create it if it doesn't exist, but for now let's assume it exists or we use an upsert logic.
  // First, delete any existing OTP for this email
  await query(`DELETE FROM password_resets WHERE email = :email`, { email });
  
  await query(
    `INSERT INTO password_resets (email, otp, expires_at) 
     VALUES (:email, :otp, :expiresAt)`,
    { email, otp, expiresAt }
  );
}

async function verifyOTP(email, otp) {
  const result = await query(
    `SELECT * FROM password_resets 
     WHERE email = :email AND otp = :otp AND expires_at > NOW() 
     LIMIT 1`,
    { email, otp }
  );
  return result.length > 0;
}

async function deleteOTP(email) {
  await query(`DELETE FROM password_resets WHERE email = :email`, { email });
}

async function updatePassword(email, userType, hashedPassword) {
  const table = userType === 'admin' ? 'admins' : 'employees';
  await query(
    `UPDATE ${table} SET password_hash = :hashedPassword WHERE email = :email`,
    { hashedPassword, email }
  );
}

module.exports = {
  findUserByEmail,
  saveOTP,
  verifyOTP,
  deleteOTP,
  updatePassword
};
