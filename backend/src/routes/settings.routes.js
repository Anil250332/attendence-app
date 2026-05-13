const express = require('express');
const settingsController = require('../controllers/settings.controller');
const { authenticate, requireSuperAdmin } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate, requireSuperAdmin);

router.get('/', settingsController.get);
router.put('/', settingsController.update);


module.exports = router;
