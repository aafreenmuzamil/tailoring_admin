import jwt from 'jsonwebtoken';
import { ApiError } from './errorHandler.js';

export const COOKIE_NAME = 'ninila_token';

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return process.env.JWT_SECRET;
};

export const requireAuth = (req, _res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      throw new ApiError(401, 'Authentication required. Please log in.');
    }
    const decoded = jwt.verify(token, getJwtSecret());
    req.admin = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
    };
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      return next(err);
    }
    return next(new ApiError(401, 'Invalid or expired session. Please log in again.'));
  }
};

export const optionalAuth = (req, _res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return next();
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.admin = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
    };
  } catch {
    // Ignore invalid token for optional auth
  }
  next();
};
