import { Router } from 'express';
import {
  getEnquiries,
  getEnquiryById,
  updateEnquiryStatus,
} from '../controllers/enquiryController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { updateEnquiryStatusValidator } from '../validators/statusValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.use(requireAuth);

router.get('/', getEnquiries);
router.get('/:id', getEnquiryById);
router.put('/:id/status', updateEnquiryStatusValidator, validateRequest, updateEnquiryStatus);

export default router;
