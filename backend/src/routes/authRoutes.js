import { Router } from 'express';
import { login, getMe, logout } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { loginValidator } from '../validators/authValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.post('/login', loginValidator, validateRequest, login);
router.get('/me', requireAuth, getMe);
router.post('/logout', logout);

export default router;
