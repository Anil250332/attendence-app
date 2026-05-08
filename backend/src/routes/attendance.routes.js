const { body, param, query } = require('express-validator');
const express = require('express');
const attendanceController = require('../controllers/attendance.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate, requirePermission('attendance'));

router.get(
  '/',
  [
    query('date').optional().isISO8601(),
    query('employeeId').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('page').optional().isInt({ min: 1 }),
    query('search').optional().isString(),
    query('status').optional().isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday']),
    query('isExport').optional().isBoolean()
  ],
  validate,
  attendanceController.list
);

router.get(
  '/stats',
  [query('days').optional().isInt({ min: 7, max: 30 })],
  validate,
  attendanceController.stats
);

router.post(
  '/manual',
  [
    body('employeeId').isInt({ min: 1 }),
    body('date').isISO8601(),
    body('checkIn').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('checkOut').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('status').isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday']),
    body('manualEntryReason').isString().notEmpty()
  ],
  validate,
  attendanceController.manual
);

router.post(
  '/manual-bulk',
  [
    body('employeeIds').isArray({ min: 1 }),
    body('date').isISO8601(),
    body('status').isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday']),
    body('manualEntryReason').isString().notEmpty()
  ],
  validate,
  attendanceController.bulkManual
);

const upload = require('../middleware/upload.middleware');

router.post(
  '/check-in',
  upload.single('photo'),
  attendanceController.checkIn
);

router.post(
  '/check-out',
  upload.single('photo'),
  attendanceController.checkOut
);

router.patch(
  '/:id',
  [
    param('id').isInt({ min: 1 }),
    body('checkIn').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('checkOut').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('status').optional().isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday']),
    body('manualEntryReason').optional().isString()
  ],
  validate,
  attendanceController.patch
);

module.exports = router;
