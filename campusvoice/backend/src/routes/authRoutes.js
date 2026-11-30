const express = require('express');
const {
  register,
  login,
  getMe,
  getUsersByRole,
  createOfficer,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/users', protect, authorize('admin'), getUsersByRole);
router.post('/officers', protect, authorize('admin'), createOfficer);

module.exports = router;
