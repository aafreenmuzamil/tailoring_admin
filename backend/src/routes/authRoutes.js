import { Router } from 'express';
import {
  getSetupStatus,
  register,
  verifyRegistrationOtp,
  login,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  resendOtp,
  getMe,
  logout,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  loginValidator,
  registerValidator,
  verifyOtpValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  resendOtpValidator,
} from '../validators/authValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const otpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many verification requests. Please try again in 15 minutes.',
});

router.get('/setup-status', getSetupStatus);
router.post('/register', otpLimiter, registerValidator, validateRequest, register);
router.post(
  '/verify-registration-otp',
  otpLimiter,
  verifyOtpValidator,
  validateRequest,
  verifyRegistrationOtp
);
router.post('/login', loginValidator, validateRequest, login);
router.post(
  '/forgot-password',
  otpLimiter,
  forgotPasswordValidator,
  validateRequest,
  forgotPassword
);
router.post(
  '/verify-reset-otp',
  otpLimiter,
  verifyOtpValidator,
  validateRequest,
  verifyResetOtp
);
router.post(
  '/reset-password',
  otpLimiter,
  resetPasswordValidator,
  validateRequest,
  resetPassword
);
router.post('/resend-otp', otpLimiter, resendOtpValidator, validateRequest, resendOtp);
router.get('/me', requireAuth, getMe);
router.post('/logout', logout);

export default router;
