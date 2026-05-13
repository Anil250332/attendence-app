const { body, param, query } = require('express-validator');
const express = require('express');
const employeeController = require('../controllers/employee.controller');
const { authenticate, requirePermission, requireAdmin } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

// router.use(authenticate, requireAdmin, requirePermission('employees')); // Replaced with per-route auth

router.get(
  '/',
  authenticate,
  [
    query('status').optional().isIn(['Active', 'Inactive']),
    query('department').optional().isString(),
    query('search').optional().isString()
  ],
  validate,
  employeeController.list
);

router.post(
  '/',
  authenticate, requireAdmin, requirePermission('employees'),
  [
    body('emp_id').isString().notEmpty().withMessage('Employee ID is required.'),
    body('name').isString().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('department').isString().notEmpty().withMessage('Department is required.'),
    body('role').isString().notEmpty().withMessage('Role is required.'),
    body('joining_date').isISO8601().withMessage('Valid joining date is required.'),
    body('phone').optional({ nullable: true }).isString(),
    body('manager_id').optional({ values: 'falsy' }).isInt({ min: 1 }),
    body('dob').optional({ nullable: true }).isISO8601(),
    body('base_salary').optional().isFloat({ min: 0 }),
    body('status').optional().isIn(['Active', 'Inactive'])
  ],
  validate,
  employeeController.create
);

router.put(
  '/:id',
  authenticate, requireAdmin, requirePermission('employees'),
  [
    param('id').isInt({ min: 1 }),
    body('emp_id').optional().isString(),
    body('email').optional().isEmail(),
    body('joining_date').optional().isISO8601(),
    body('dob').optional({ nullable: true }).isISO8601(),
    body('manager_id').optional({ values: 'falsy' }).isInt({ min: 1 }),
    body('base_salary').optional().isFloat({ min: 0 }),
    body('status').optional().isIn(['Active', 'Inactive'])
  ],
  validate,
  employeeController.update
);

router.patch(
  '/:id/toggle-status',
  authenticate, requireAdmin, requirePermission('employees'),
  [param('id').isInt({ min: 1 })],
  validate,
  employeeController.toggleStatus
);

router.delete(
  '/:id',
  authenticate, requireAdmin, requirePermission('employees'),
  [param('id').isInt({ min: 1 })],
  validate,
  employeeController.remove
);

module.exports = router;
