import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool, { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';
import { COOKIE_NAME } from '../middleware/authMiddleware.js';

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
};

export const getSetupStatus = async (_req, res, next) => {
  try {
    const result = await query('SELECT COUNT(*)::int AS count FROM admins');
    const hasAdmin = result.rows[0].count > 0;
    const setupRequired = !hasAdmin;
    res.json({
      success: true,
      setupRequired,
      data: { hasAdmin, setupRequired },
    });
  } catch (err) {
    next(err);
  }
};

export const registerFirstAdmin = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    await client.query('BEGIN');
    // Prevent concurrent first-admin creation
    await client.query('LOCK TABLE admins IN EXCLUSIVE MODE');

    const countRes = await client.query('SELECT COUNT(*)::int AS count FROM admins');
    if (countRes.rows[0].count > 0) {
      await client.query('ROLLBACK');
      throw new ApiError(
        403,
        'First-time admin setup is already completed. Public registration is disabled.'
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const insertRes = await client.query(
      `INSERT INTO admins (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name.trim(), normalizedEmail, passwordHash]
    );

    await client.query('COMMIT');

    const admin = insertRes.rows[0];
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured');
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email, name: admin.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie(COOKIE_NAME, token, getCookieOptions());

    res.status(201).json({
      success: true,
      message: 'First admin account created successfully.',
      data: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    next(err);
  } finally {
    client.release();
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const result = await query(
      'SELECT id, name, email, password_hash, created_at FROM admins WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      throw new ApiError(401, 'Invalid email address or password.');
    }

    const admin = result.rows[0];
    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email address or password.');
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured');
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email, name: admin.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie(COOKIE_NAME, token, getCookieOptions());

    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, created_at FROM admins WHERE id = $1',
      [req.admin.id]
    );

    if (result.rows.length === 0) {
      throw new ApiError(401, 'Admin account no longer exists.');
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const logout = (_req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });

  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
};
