import { Router } from 'express';
import {
  getAppointments,
  getAppointmentById,
  updateAppointmentStatus,
} from '../controllers/appointmentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { updateAppointmentStatusValidator } from '../validators/statusValidator.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.use(requireAuth);

router.get('/', getAppointments);
router.get('/:id', getAppointmentById);
router.put('/:id/status', updateAppointmentStatusValidator, validateRequest, updateAppointmentStatus);

export default router;
