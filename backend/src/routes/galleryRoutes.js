import { Router } from 'express';
import {
  getGalleryItems,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
} from '../controllers/galleryController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { galleryValidator } from '../validators/galleryValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.get('/', getGalleryItems);
router.post(
  '/',
  requireAuth,
  uploadImage.single('image'),
  galleryValidator,
  validateRequest,
  createGalleryItem
);
router.put(
  '/:id',
  requireAuth,
  uploadImage.single('image'),
  galleryValidator,
  validateRequest,
  updateGalleryItem
);
router.delete('/:id', requireAuth, deleteGalleryItem);

export default router;
