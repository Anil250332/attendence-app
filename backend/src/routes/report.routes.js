const express = require('express');
const reportController = require('../controllers/report.controller');
const { authenticate, requirePermission } = require('../middleware/auth.middleware');

const router = express.Router();

// Allow access if user has either 'reports' or 'attendance' permission
router.use(authenticate, (req, res, next) => {
  const { role, permissions } = req.user;
  if (role === 'Super Admin' || permissions.includes('reports') || permissions.includes('attendance')) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Permission 'reports' or 'attendance' is required."
  });
});

router.get('/summary', reportController.getSummary);
router.get('/export/pdf', reportController.exportPdf);

module.exports = router;

