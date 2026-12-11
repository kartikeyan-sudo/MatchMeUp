const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/auth.controller');

const router = express.Router();

const authEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    error: 'Too many verification requests. Please wait a few minutes and try again.'
  }
});

router.post('/signup', authEmailLimiter, authController.signup);
router.post('/resend-verification', authEmailLimiter, authController.resendVerification);

module.exports = router;
