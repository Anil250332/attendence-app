const { body, param, query } = require('express-validator');
const express = require('express');
const dailyReportController = require('../controllers/daily-report.controller');
const { authenticate, requirePermission, requireAdmin } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);

router.get(
  '/me',
  [
    query('page').optional({ checkFalsy: true }).isInt({ min: 1 }),
    query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }),
    query('from').optional({ checkFalsy: true }).isISO8601(),
    query('to').optional({ checkFalsy: true }).isISO8601()
  ],
  validate,
  dailyReportController.myReports
);

router.get('/me/today', dailyReportController.myTodayStatus);

router.post(
  '/me/today',
  [
    body('assignedTask').isString().trim().notEmpty().withMessage('Assigned task is required.'),
    body('completedWork').isString().trim().notEmpty().withMessage('Completed work is required.'),
    body('pendingWork').isString().trim().notEmpty().withMessage('Pending work is required.')
  ],
  validate,
  dailyReportController.submitToday
);

router.get(
  '/manager',
  requirePermission('reports'),
  [
    query('date').optional({ checkFalsy: true }).isISO8601(),
    query('from').optional({ checkFalsy: true }).isISO8601(),
    query('to').optional({ checkFalsy: true }).isISO8601(),
    query('employeeId').optional({ checkFalsy: true }).isInt({ min: 1 }),
    query('status').optional({ checkFalsy: true }).isIn(['Submitted', 'Seen']),
    query('page').optional({ checkFalsy: true }).isInt({ min: 1 }),
    query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }),
    query('search').optional({ checkFalsy: true }).isString()
  ],
  validate,
  dailyReportController.managerReports
);

router.get(
  '/manager/today',
  requirePermission('reports'),
  dailyReportController.managerToday
);

router.get(
  '/manager/:id',
  requirePermission('reports'),
  [param('id').isInt({ min: 1 })],
  validate,
  dailyReportController.managerReportDetails
);

router.post(
  '/manager/enable',
  requirePermission('reports'),
  [
    body('employeeId').isInt({ min: 1 }),
    body('reportDate').optional({ checkFalsy: true }).isISO8601(),
    body('enabledUntil').optional({ checkFalsy: true }).isISO8601(),
    body('reason').optional({ nullable: true }).isString()
  ],
  validate,
  dailyReportController.enableToday
);

router.get(
  '/admin',
  requireAdmin,
  requirePermission('reports'),
  [
    query('date').optional({ checkFalsy: true }).isISO8601(),
    query('from').optional({ checkFalsy: true }).isISO8601(),
    query('to').optional({ checkFalsy: true }).isISO8601(),
    query('employeeId').optional({ checkFalsy: true }).isInt({ min: 1 }),
    query('managerId').optional({ checkFalsy: true }).isInt({ min: 1 }),
    query('department').optional({ checkFalsy: true }).isString(),
    query('status').optional({ checkFalsy: true }).isIn(['Submitted', 'Seen']),
    query('page').optional({ checkFalsy: true }).isInt({ min: 1 }),
    query('limit').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }),
    query('search').optional({ checkFalsy: true }).isString()
  ],
  validate,
  dailyReportController.adminReports
);

router.get(
  '/admin/:id',
  requireAdmin,
  requirePermission('reports'),
  [param('id').isInt({ min: 1 })],
  validate,
  dailyReportController.adminReportDetails
);

module.exports = router;
