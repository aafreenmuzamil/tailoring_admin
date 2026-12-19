import { body } from 'express-validator';

export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Confirmed', 'Closed'];
export const APPOINTMENT_STATUSES = ['Pending', 'Approved', 'Rejected', 'Completed'];
export const ORDER_STATUSES = ['Received', 'In Progress', 'Ready', 'Delivered'];

export const updateEnquiryStatusValidator = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(ENQUIRY_STATUSES)
    .withMessage(`Status must be one of: ${ENQUIRY_STATUSES.join(', ')}`),
];

export const updateAppointmentStatusValidator = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(APPOINTMENT_STATUSES)
    .withMessage(`Status must be one of: ${APPOINTMENT_STATUSES.join(', ')}`),
];

export const updateOrderStatusValidator = [
  body('status')
    .trim()
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(ORDER_STATUSES)
    .withMessage(`Status must be one of: ${ORDER_STATUSES.join(', ')}`),
];
