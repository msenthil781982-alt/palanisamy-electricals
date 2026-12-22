const express = require('express');
const { getReport } = require('../controllers/reportController');
const { protect, requirePermission } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/:type', requirePermission('canViewReports'), getReport);

module.exports = router;

