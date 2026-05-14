const { body, param, query } = require('express-validator');
const express = require('express');
const leaveController = require('../controllers/leave.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate, requirePermission('leaves'));

router.get(
  '/',
  [
    query('adminStatus').optional().isIn(['Pending', 'Approved', 'Rejected', 'All']),
    query('managerStatus').optional().isIn(['Pending', 'Approved', 'Rejected', 'All']),
    query('employeeId').optional().isInt({ min: 1 }),
    query('type').optional().isIn(['Sick', 'Annual', 'Casual']),
    query('search').optional().isString(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 10000 }),
    query('personal').optional().isBoolean(),
    query('needsAdminApproval').optional().isBoolean()
  ],
  validate,
  leaveController.list
);

router.post(
  '/',
  [
    body('employeeId').isInt({ min: 1 }),
    body('type').isIn(['Sick', 'Annual', 'Casual']),
    body('startDate').isISO8601(),
    body('endDate').isISO8601(),
    body('reason').isString().notEmpty(),
    body('managerStatus').optional().isIn(['Pending', 'Approved', 'Rejected'])
  ],
  validate,
  leaveController.create
);

router.patch(
  '/:id/status',
  [
    param('id').isInt({ min: 1 }),
    body('adminStatus').optional().isIn(['Pending', 'Approved', 'Rejected']),
    body('managerStatus').optional().isIn(['Pending', 'Approved', 'Rejected']),
    body('rejectionReason').optional().isString()
  ],
  validate,
  leaveController.updateStatus
);

router.get(
  '/summary',
  [
    query('month').optional().isInt({ min: 1, max: 12 }),
    query('year').optional().isInt({ min: 2000, max: 2100 })
  ],
  validate,
  leaveController.summary
);

module.exports = router;
