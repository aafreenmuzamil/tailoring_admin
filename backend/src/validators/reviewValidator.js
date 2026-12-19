import { body } from 'express-validator';

export const createReviewValidator = [
  body('customer_name')
    .trim()
    .notEmpty()
    .withMessage('Customer name is required.')
    .isLength({ max: 150 })
    .withMessage('Customer name must not exceed 150 characters.'),
  body('rating')
    .notEmpty()
    .withMessage('Rating is required.')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5.')
    .toInt(),
  body('feedback')
    .trim()
    .notEmpty()
    .withMessage('Feedback is required.'),
  body('service_id')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage('Invalid service ID.')
    .toInt(),
];
