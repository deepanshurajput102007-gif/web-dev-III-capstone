const express = require('express');
const { getAnalyticsReport } = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/analytics', protect, authorize('admin', 'officer'), getAnalyticsReport);

module.exports = router;
