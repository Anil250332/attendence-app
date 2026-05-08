const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { env } = require('../config/env');

const adminSelect = `
  id,
  name,
  email,
  role,
  permissions,
  status,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

function parseAdmin(admin) {
  if (!admin) {
    return null;
  }

  return {
    ...admin,
    permissions: Array.isArray(admin.permissions)
      ? admin.permissions
      : JSON.parse(admin.permissions || '[]')
  };
}

async function listAdmins() {
  const rows = await query(
    `SELECT ${adminSelect}
     FROM admins
     ORDER BY name ASC`
  );
  return rows.map(parseAdmin);
}

async function createAdmin(payload, actor) {
  if (payload.role === 'Super Admin' && actor.role !== 'Super Admin') {
    const error = new Error('Managers cannot create Super Admin accounts.');
    error.status = 403;
    throw error;
  }

  const passwordHash = await bcrypt.hash(payload.password, env.bcryptRounds);

  try {
    const result = await query(
      `INSERT INTO admins (name, email, password_hash, role, permissions, status)
       VALUES (:name, :email, :passwordHash, :role, :permissions, :status)`,
      {
        name: payload.name,
        email: payload.email,
        passwordHash,
        role: payload.role || 'Manager',
        permissions: JSON.stringify(payload.permissions || []),
        status: payload.status || 'Active'
      }
    );

    const rows = await query(
      `SELECT ${adminSelect}
       FROM admins
       WHERE id = :id
       LIMIT 1`,
      { id: result.insertId }
    );

    return parseAdmin(rows[0]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      error.status = 409;
      error.message = 'Admin email already exists.';
    }
    throw error;
  }
}

async function getAdminById(id) {
  const rows = await query(
    `SELECT ${adminSelect}
     FROM admins
     WHERE id = :id
     LIMIT 1`,
    { id }
  );
  return parseAdmin(rows[0]);
}

async function updateAdmin(id, payload, actor) {
  const existing = await getAdminById(id);
  if (!existing) {
    const error = new Error('Admin not found.');
    error.status = 404;
    throw error;
  }

  // Managers cannot promote others to Super Admin
  if (payload.role === 'Super Admin' && existing.role !== 'Super Admin' && actor.role !== 'Super Admin') {
    const error = new Error('Managers cannot promote accounts to Super Admin.');
    error.status = 403;
    throw error;
  }

  const updates = {
    name: payload.name ?? existing.name,
    email: payload.email ?? existing.email,
    role: payload.role ?? existing.role,
    permissions: payload.permissions ? JSON.stringify(payload.permissions) : JSON.stringify(existing.permissions),
    status: payload.status ?? existing.status
  };

  let passwordClause = '';
  const params = { ...updates, id };

  if (payload.password) {
    params.passwordHash = await bcrypt.hash(payload.password, env.bcryptRounds);
    passwordClause = ', password_hash = :passwordHash';
  }

  try {
    await query(
      `UPDATE admins
       SET name = :name,
           email = :email,
           role = :role,
           permissions = :permissions,
           status = :status
           ${passwordClause}
       WHERE id = :id`,
      params
    );

    return getAdminById(id);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      error.status = 409;
      error.message = 'Admin email already exists.';
    }
    throw error;
  }
}

async function toggleAdminStatus(id) {
  const admin = await getAdminById(id);
  if (!admin) {
    const error = new Error('Admin not found.');
    error.status = 404;
    throw error;
  }

  const newStatus = admin.status === 'Active' ? 'Inactive' : 'Active';
  await query(
    `UPDATE admins SET status = :status WHERE id = :id`,
    { status: newStatus, id }
  );

  return getAdminById(id);
}

module.exports = {
  createAdmin,
  listAdmins,
  getAdminById,
  updateAdmin,
  toggleAdminStatus
};
