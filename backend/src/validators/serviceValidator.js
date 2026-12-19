import { body } from 'express-validator';

export const serviceValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Service name is required.')
    .isLength({ max: 150 })
    .withMessage('Service name must not exceed 150 characters.'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required.')
    .isLength({ max: 100 })
    .withMessage('Category must not exceed 100 characters.'),
  body('description')
    .optional({ nullable: true })
    .trim(),
  body('starting_price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Starting price must be a positive number.'),
  body('estimated_duration')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Estimated duration must not exceed 100 characters.'),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('Active status must be a boolean.')
    .toBoolean(),
];
