const express = require('express');
const reportController = require('../controllers/report.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate, requirePermission('attendance')); // Reuse attendance permission for reports

router.get('/summary', reportController.getSummary);
router.get('/export/pdf', reportController.exportPdf);

module.exports = router;

