// Records Routes — Access, audit, search
const express = require('express');
const router = express.Router();
const {
  requestAccess,
  getPatientRecords,
  getAuditLog,
  searchPatients
} = require('../controllers/recordController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// POST /api/records/request-access — Doctor/insurer requests access
router.post('/request-access', authorize('doctor', 'insurance'), requestAccess);

// GET /api/records/patient/:patientId — View patient records (consent-gated)
router.get('/patient/:patientId', authorize('doctor', 'insurance'), getPatientRecords);

// GET /api/records/search-patients — Search patients by name/email
router.get('/search-patients', authorize('doctor', 'insurance'), searchPatients);

// GET /api/records/audit-log — View audit trail (all roles)
router.get('/audit-log', getAuditLog);

module.exports = router;
