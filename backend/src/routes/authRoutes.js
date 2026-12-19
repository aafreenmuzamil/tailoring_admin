import { Router } from 'express';
import {
  getSetupStatus,
  registerFirstAdmin,
  login,
  getMe,
  logout,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { loginValidator, registerValidator } from '../validators/authValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.get('/setup-status', getSetupStatus);
router.post('/register', registerValidator, validateRequest, registerFirstAdmin);
router.post('/login', loginValidator, validateRequest, login);
router.get('/me', requireAuth, getMe);
router.post('/logout', logout);

export default router;
