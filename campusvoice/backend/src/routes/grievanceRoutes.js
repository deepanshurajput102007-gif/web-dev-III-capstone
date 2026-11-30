const express = require('express');
const {
  createGrievance,
  getGrievances,
  getGrievanceById,
  updateGrievanceStatus,
  reassignGrievance,
} = require('../controllers/grievanceController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, authorize('complainant', 'admin'), createGrievance);
router.get('/', protect, getGrievances);
router.get('/:id', protect, getGrievanceById);
router.patch('/:id/status', protect, authorize('officer', 'admin'), updateGrievanceStatus);
router.patch('/:id/reassign', protect, authorize('admin'), reassignGrievance);

module.exports = router;
