const { body, query } = require('express-validator');
const express = require('express');
const meController = require('../controllers/me.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate); // Only authenticated users can access /api/me

router.get('/profile', meController.getProfile);

router.get(
  '/attendance',
  [query('limit').optional().isInt({ min: 1, max: 100 })],
  validate,
  meController.getAttendance
);

router.get('/leaves', meController.getLeaves);

router.get('/salaries', meController.getSalaries);

router.post(
  '/change-password',
  [
    body('oldPassword').isString().notEmpty(),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters.')
  ],
  validate,
  meController.changePassword
);

const upload = require('../middleware/upload.middleware');

router.post(
  '/attendance',
  upload.single('photo'),
  [
    body('type').isIn(['IN', 'OUT']),
    body('location').optional().isString()
  ],
  validate,
  meController.markAttendance
);

router.post(
  '/leaves',
  [
    body('type').isIn(['Sick', 'Annual', 'Casual']),
    body('startDate').isISO8601(),
    body('endDate').isISO8601(),
    body('reason').isString().notEmpty()
  ],
  validate,
  meController.applyLeave
);

router.post(
  '/push-token',
  [
    body('token').isString().notEmpty()
  ],
  validate,
  meController.registerPushToken
);

module.exports = router;
