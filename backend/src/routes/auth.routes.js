const { body } = require('express-validator');
const express = require('express');
const { login, logout } = require('../controllers/auth.controller');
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

module.exports = router;
