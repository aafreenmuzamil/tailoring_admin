import { ApiError } from '../middleware/errorHandler.js';

const buckets = new Map();

export const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 15, message } = {}) => {
  return (req, _res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const entry = buckets.get(key);

    if (!entry || now > entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= max) {
      return next(
        new ApiError(
          429,
          message || 'Too many requests. Please wait a few minutes and try again.'
        )
      );
    }

    entry.count += 1;
    return next();
  };
};
