const { body, param, query } = require('express-validator');
const express = require('express');
const attendanceController = require('../controllers/attendance.controller');
const { authenticate, requirePermission, requireAdmin } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

// router.use(authenticate, requirePermission('attendance')); // Moved to per-route check

router.get(
  '/',
  authenticate,
  (req, res, next) => {
    const { role, permissions } = req.user;
    if (role === 'Super Admin' || permissions.includes('attendance') || permissions.includes('reports')) return next();
    return res.status(403).json({ success: false, message: "Permission 'attendance' or 'reports' is required." });
  },
  requireAdmin,
  [
    query('date').optional().isISO8601(),
    query('employeeId').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 10000 }),
    query('page').optional().isInt({ min: 1 }),
    query('search').optional().isString(),
    query('status').optional().isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday', 'UnapprovedLeave']),
    query('isExport').optional().isBoolean()
  ],
  validate,
  attendanceController.list
);

router.get(
  '/stats',
  authenticate,
  (req, res, next) => {
    const { role, permissions } = req.user;
    if (role === 'Super Admin' || permissions.includes('attendance') || permissions.includes('reports')) return next();
    return res.status(403).json({ success: false, message: "Permission 'attendance' or 'reports' is required." });
  },
  requireAdmin,
  [query('days').optional().isInt({ min: 7, max: 30 })],
  validate,
  attendanceController.stats
);

router.post(
  '/manual',
  authenticate, requirePermission('attendance'),
  requireAdmin,
  [
    body('employeeId').isInt({ min: 1 }),
    body('date').isISO8601(),
    body('checkIn').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('checkOut').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('status').isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday', 'UnapprovedLeave']),
    body('manualEntryReason').isString().notEmpty()
  ],
  validate,
  attendanceController.manual
);

router.post(
  '/manual-bulk',
  authenticate, requirePermission('attendance'),
  requireAdmin,
  [
    body('employeeIds').isArray({ min: 1 }),
    body('date').isISO8601(),
    body('status').isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday', 'UnapprovedLeave']),
    body('manualEntryReason').isString().notEmpty()
  ],
  validate,
  attendanceController.bulkManual
);

const upload = require('../middleware/upload.middleware');

router.post(
  '/check-in',
  authenticate,
  upload.single('photo'),
  attendanceController.checkIn
);

router.post(
  '/check-out',
  authenticate,
  upload.single('photo'),
  attendanceController.checkOut
);

router.patch(
  '/:id',
  authenticate, requirePermission('attendance'),
  requireAdmin,
  [
    param('id').isInt({ min: 1 }),
    body('checkIn').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('checkOut').optional({ nullable: true }).matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('status').optional().isIn(['Present', 'Absent', 'Late', 'WFH', 'HalfDay', 'Leave', 'Holiday', 'UnapprovedLeave']),
    body('manualEntryReason').optional().isString()
  ],
  validate,
  attendanceController.patch
);

module.exports = router;
