const express = require('express');
const auditController = require('../controllers/audit.controller');
const { authenticate, requireSuperAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate, requireSuperAdmin); // Only Super Admins can see audit logs

router.get('/', auditController.list);

module.exports = router;
