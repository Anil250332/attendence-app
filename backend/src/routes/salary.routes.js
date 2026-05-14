const { body, query } = require('express-validator');
const express = require('express');
const salaryController = require('../controllers/salary.controller');
const { authenticate, requirePermission, requireAdmin } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate, requireAdmin, requirePermission('salary'));

router.post(
  '/calculate',
  [
    body('month').isInt({ min: 1, max: 12 }),
    body('year').isInt({ min: 2000, max: 2100 }),
    body('employeeId').optional().isInt({ min: 1 }),
    body('baseSalary').optional().isFloat({ min: 0 })
  ],
  validate,
  salaryController.calculate
);

router.get(
  '/payslip',
  [
    query('employeeId').isInt({ min: 1 }),
    query('month').isInt({ min: 1, max: 12 }),
    query('year').isInt({ min: 2000, max: 2100 }),
    query('format').optional().isIn(['json', 'pdf'])
  ],
  validate,
  salaryController.payslip
);

router.get(
  '/',
  [
    query('month').optional().isInt({ min: 1, max: 12 }),
    query('year').optional().isInt({ min: 2000, max: 2100 }),
    query('status').optional().isIn(['Pending', 'Processed', 'Paid'])
  ],
  validate,
  salaryController.list
);

router.patch(
  '/update-status',
  [
    body('salaryId').notEmpty(),
    body('status').isIn(['Processed', 'Paid', 'Pending']),
    body('adjustmentReview').optional().isString(),
    body('adjustmentAmount').optional().isNumeric()
  ],
  validate,
  salaryController.updateStatus
);

module.exports = router;
