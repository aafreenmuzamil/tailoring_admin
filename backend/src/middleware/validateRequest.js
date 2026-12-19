import { validationResult } from 'express-validator';
import { ApiError } from './errorHandler.js';

export const validateRequest = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return next(new ApiError(400, formatted[0].message, formatted));
  }
  next();
};
