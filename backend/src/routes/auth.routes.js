const { body } = require('express-validator');
const express = require('express');
const { 
  login, 
  logout, 
  forgotPassword, 
  resetPassword 
} = require('../controllers/auth.controller');
const { validate } = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('A valid email is required.'),
    body('password').isString().notEmpty().withMessage('Password is required.')
  ],
  validate,
  login
);

router.post('/logout', authenticate, logout);

router.post(
  '/forgot-password',
  [
    body('email').isEmail().withMessage('A valid email is required.')
  ],
  validate,
  forgotPassword
);

router.post(
  '/reset-password',
  [
    body('email').isEmail().withMessage('A valid email is required.'),
    body('otp').isString().isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits.'),
    body('newPassword').isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters.')
  ],
  validate,
  resetPassword
);

module.exports = router;
