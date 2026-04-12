// Patient Routes
const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  uploadRecord,
  getRecords,
  getHealthSuggestions
} = require('../controllers/patientController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication + patient role
router.use(protect);
router.use(authorize('patient'));

// GET /api/patients/profile — Get FHIR patient profile
router.get('/profile', getProfile);

// PUT /api/patients/profile — Update patient profile
router.put('/profile', updateProfile);

// POST /api/patients/records — Upload a medical record
router.post('/records', uploadRecord);

// GET /api/patients/records — List patient's records
router.get('/records', getRecords);

// GET /api/patients/health-suggestions — Mock AI health tips
router.get('/health-suggestions', getHealthSuggestions);

module.exports = router;
