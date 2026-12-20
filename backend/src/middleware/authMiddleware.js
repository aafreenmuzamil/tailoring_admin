import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { ApiError } from './errorHandler.js';

export const COOKIE_NAME = 'ninila_token';

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return process.env.JWT_SECRET;
};

export const requireAuth = async (req, _res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      throw new ApiError(401, 'Authentication required. Please log in.');
    }
    const decoded = jwt.verify(token, getJwtSecret());

    const adminRes = await query(
      'SELECT id, name, email, role, is_verified, token_version FROM admins WHERE id = $1',
      [decoded.id]
    );
    if (adminRes.rows.length === 0) {
      throw new ApiError(401, 'Admin account no longer exists.');
    }

    const admin = adminRes.rows[0];
    if (!admin.is_verified) {
      throw new ApiError(403, 'Please verify your email address before continuing.');
    }
    if (
      typeof decoded.tokenVersion === 'number' &&
      decoded.tokenVersion !== admin.token_version
    ) {
      throw new ApiError(401, 'Session expired. Please log in again.');
    }

    req.admin = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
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
