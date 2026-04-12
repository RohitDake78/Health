// Auth Routes
const express = require('express');
const router = express.Router();
const { signup, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// POST /api/auth/signup — Register a new user
router.post('/signup', signup);

// POST /api/auth/login — Authenticate and get token
router.post('/login', login);

// GET /api/auth/me — Get current user profile (protected)
router.get('/me', protect, getMe);

module.exports = router;
