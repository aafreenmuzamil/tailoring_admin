import { Router } from 'express';
import {
  getReviews,
  getReviewById,
  createReview,
} from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { createReviewValidator } from '../validators/reviewValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

// Public endpoint for customer website review submission
router.post('/', createReviewValidator, validateRequest, createReview);

// Authenticated admin endpoints
router.get('/', requireAuth, getReviews);
router.get('/:id', requireAuth, getReviewById);

export default router;
