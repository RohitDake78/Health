// Consent Routes
const express = require('express');
const router = express.Router();
const {
  grantConsent,
  revokeConsent,
  getMyConsents,
  getReceivedConsents
} = require('../controllers/consentController');
const { protect, authorize } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// POST /api/consent/grant — Patient grants consent (patient only)
router.post('/grant', authorize('patient'), grantConsent);

// PUT /api/consent/revoke/:id — Patient revokes consent (patient only)
router.put('/revoke/:id', authorize('patient'), revokeConsent);

// GET /api/consent/my-consents — Patient views their consents (patient only)
router.get('/my-consents', authorize('patient'), getMyConsents);

// GET /api/consent/received — Doctor/insurer views received consents
router.get('/received', authorize('doctor', 'insurance'), getReceivedConsents);

module.exports = router;
