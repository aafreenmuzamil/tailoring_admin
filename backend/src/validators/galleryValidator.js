import { body } from 'express-validator';

export const GALLERY_CATEGORIES = [
  'Bridal Blouse',
  'Aari Embroidery',
  'Hand Embroidery',
  'Saree Designs',
  'Fabric Painting',
  'Other Designs',
];

export const galleryValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Design title is required.')
    .isLength({ max: 150 })
    .withMessage('Title must not exceed 150 characters.'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required.')
    .isIn(GALLERY_CATEGORIES)
    .withMessage('Invalid gallery category selected.'),
  body('description')
    .optional({ nullable: true })
    .trim(),
];
