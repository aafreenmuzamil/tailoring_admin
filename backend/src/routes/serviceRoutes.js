import { Router } from 'express';
import {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';
import { requireAuth, optionalAuth } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { serviceValidator } from '../validators/serviceValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.get('/', optionalAuth, getServices);
router.get('/:id', optionalAuth, getServiceById);
router.post(
  '/',
  requireAuth,
  uploadImage.single('image'),
  serviceValidator,
  validateRequest,
  createService
);
router.put(
  '/:id',
  requireAuth,
  uploadImage.single('image'),
  serviceValidator,
  validateRequest,
  updateService
);
router.delete('/:id', requireAuth, deleteService);

export default router;
