const { body, param } = require('express-validator');
const express = require('express');
const adminController = require('../controllers/admin.controller');
const { authenticate, requirePermission, requireSuperAdmin } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('admins'), adminController.list);

router.post(
  '/',
  requirePermission('admins'),
  [
    body('name').isString().notEmpty(),
    body('email').isEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('role').optional().isIn(['Super Admin', 'Manager', 'HR Admin', 'Finance Admin']),
    body('permissions').isArray(),
    body('permissions.*').isIn(['employees', 'attendance', 'leaves', 'salary', 'admins', 'reports', 'audit', 'settings']),
    body('status').optional().isIn(['Active', 'Inactive'])
  ],
  validate,
  adminController.create
);

router.put(
  '/:id',
  requirePermission('admins'),
  [
    param('id').isInt({ min: 1 }),
    body('name').optional().isString().notEmpty(),
    body('email').optional().isEmail(),
    body('password').optional().isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('role').optional().isIn(['Super Admin', 'Manager', 'HR Admin', 'Finance Admin']),
    body('permissions').optional().isArray(),
    body('status').optional().isIn(['Active', 'Inactive'])
  ],
  validate,
  adminController.update
);

router.patch(
  '/:id/toggle-status',
  requirePermission('admins'),
  [param('id').isInt({ min: 1 })],
  validate,
  adminController.toggleStatus
);

module.exports = router;
