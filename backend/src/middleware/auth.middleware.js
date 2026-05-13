const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { env } = require('../config/env');

async function authenticate(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const [, token] = header.match(/^Bearer\s+(.+)$/i) || [];

    if (!token) {
      return res.status(401).json({ message: 'Authentication token is required.' });
    }

    const payload = jwt.verify(token, env.jwtSecret);
    let user;

    if (payload.isEmployee) {
      const employees = await query(
        `SELECT id, name, email, role, status
         FROM employees
         WHERE id = :id
         LIMIT 1`,
        { id: payload.id }
      );
      user = employees[0];
    } else {
      const admins = await query(
        `SELECT id, name, email, role, permissions, status
         FROM admins
         WHERE id = :id
         LIMIT 1`,
        { id: payload.id }
      );
      user = admins[0];
    }

    if (!user || user.status !== 'Active') {
      return res.status(401).json({ message: 'User account is inactive or unavailable.' });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: payload.role || user.role, // Use role from token for forced manager role
      permissions: payload.permissions || (Array.isArray(user.permissions)
        ? user.permissions
        : JSON.parse(user.permissions || '[]')),
      isEmployee: !!payload.isEmployee
    };

    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication is required.' });
    }

    if (req.user.role === 'Super Admin' || req.user.permissions.includes(permission)) {
      return next();
    }

    return res.status(403).json({ message: `Permission '${permission}' is required.` });
  };
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication is required.' });
  }

  if (req.user.isEmployee) {
    return res.status(403).json({ message: 'Access denied. Only administrators can access this resource.' });
  }

  return next();
}

function requireSuperAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication is required.' });
  }

  if (req.user.role !== 'Super Admin') {
    return res.status(403).json({ message: 'Only Super Admin can perform this action.' });
  }

  return next();
}

module.exports = {
  authenticate,
  requirePermission,
  requireSuperAdmin,
  requireAdmin
};
