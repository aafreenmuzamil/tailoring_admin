import { Router } from 'express';
import {
  getOrders,
  getOrderById,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { updateOrderStatusValidator } from '../validators/statusValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.use(requireAuth);

router.get('/', getOrders);
router.get('/:id', getOrderById);
router.put('/:id/status', updateOrderStatusValidator, validateRequest, updateOrderStatus);

export default router;
