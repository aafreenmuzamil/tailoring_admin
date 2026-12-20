import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool, { query } from '../config/db.js';
import { ApiError } from '../middleware/errorHandler.js';
import { COOKIE_NAME } from '../middleware/authMiddleware.js';
import { sendOtpEmail } from '../services/emailService.js';

const OTP_EXPIRY_MINUTES = 5;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
};

const signAdminToken = (admin) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign(
    {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role || 'admin',
      tokenVersion: admin.token_version ?? 0,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

const generateFourDigitOtp = () => String(crypto.randomInt(1000, 10000));

const createAndSendOtp = async (email, purpose) => {
  // Clean up expired OTPs and invalidate previous unused OTPs for this email+purpose
  await query("DELETE FROM auth_otps WHERE expires_at < NOW() - INTERVAL '1 day'");
  await query(
    `UPDATE auth_otps
     SET used_at = NOW()
     WHERE LOWER(email) = $1 AND purpose = $2 AND used_at IS NULL`,
    [email, purpose]
  );

  const otp = generateFourDigitOtp();
  const otpHash = await bcrypt.hash(otp, 10);

  await query(
    `INSERT INTO auth_otps (email, purpose, otp_hash, expires_at)
     VALUES ($1, $2, $3, NOW() + INTERVAL '${OTP_EXPIRY_MINUTES} minutes')`,
    [email, purpose, otpHash]
  );

  await sendOtpEmail({ to: email, otp, purpose });
};

const verifyOtpRecord = async (email, purpose, otp) => {
  const res = await query(
    `SELECT * FROM auth_otps
     WHERE LOWER(email) = $1 AND purpose = $2 AND used_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [email, purpose]
  );

  if (res.rows.length === 0) {
    throw new ApiError(400, 'No active verification code found. Please request a new one.');
  }

  const record = res.rows[0];

  if (new Date(record.expires_at) < new Date()) {
    await query('UPDATE auth_otps SET used_at = NOW() WHERE id = $1', [record.id]);
    throw new ApiError(400, 'Verification code has expired. Please request a new one.');
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    await query('UPDATE auth_otps SET used_at = NOW() WHERE id = $1', [record.id]);
    throw new ApiError(
      429,
      'Maximum verification attempts exceeded. Please request a new code.'
    );
  }

  const isMatch = await bcrypt.compare(otp, record.otp_hash);
  if (!isMatch) {
    await query('UPDATE auth_otps SET attempts = attempts + 1 WHERE id = $1', [
      record.id,
    ]);
    const remaining = MAX_OTP_ATTEMPTS - (record.attempts + 1);
    throw new ApiError(
      400,
      remaining > 0
        ? `Invalid verification code. ${remaining} attempt(s) remaining.`
        : 'Maximum verification attempts exceeded. Please request a new code.'
    );
  }

  return record;
};

export const getSetupStatus = async (_req, res, next) => {
  try {
    const result = await query('SELECT COUNT(*)::int AS count FROM admins WHERE is_verified = TRUE');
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

export const register = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await client.query(
      'SELECT id, is_verified FROM admins WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (existing.rows.length > 0 && existing.rows[0].is_verified) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    if (existing.rows.length > 0 && !existing.rows[0].is_verified) {
      await client.query(
        `UPDATE admins
         SET name = $1, password_hash = $2, role = 'admin'
         WHERE id = $3`,
        [name.trim(), passwordHash, existing.rows[0].id]
      );
    } else {
      await client.query(
        `INSERT INTO admins (name, email, password_hash, is_verified, role)
         VALUES ($1, $2, $3, FALSE, 'admin')`,
        [name.trim(), normalizedEmail, passwordHash]
      );
    }

    await createAndSendOtp(normalizedEmail, 'register');

    res.status(201).json({
      success: true,
      requiresVerification: true,
      message: 'Verification code sent to your email address.',
      data: { email: normalizedEmail },
    });
  } catch (err) {
    next(err);
  } finally {
    client.release();
  }
};

export const verifyRegistrationOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const record = await verifyOtpRecord(normalizedEmail, 'register', otp.trim());

    await query('UPDATE auth_otps SET verified_at = NOW(), used_at = NOW() WHERE id = $1', [
      record.id,
    ]);

    const adminRes = await query(
      `UPDATE admins
       SET is_verified = TRUE
       WHERE LOWER(email) = $1
       RETURNING id, name, email, role, token_version`,
      [normalizedEmail]
    );

    if (adminRes.rows.length === 0) {
      throw new ApiError(404, 'Admin account not found.');
    }

    const admin = adminRes.rows[0];
    const token = signAdminToken(admin);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    res.json({
      success: true,
      message: 'Email verified successfully. Welcome to NiNila!',
      data: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const result = await query(
      'SELECT id, name, email, password_hash, is_verified, role, token_version FROM admins WHERE LOWER(email) = $1',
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

    if (!admin.is_verified) {
      throw new ApiError(
        403,
        'Your email address is not verified yet. Please complete email verification.'
      );
    }

    const token = signAdminToken(admin);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const adminRes = await query(
      'SELECT id, is_verified FROM admins WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (adminRes.rows.length > 0 && adminRes.rows[0].is_verified) {
      await createAndSendOtp(normalizedEmail, 'reset');
    }

    // Always return a generic message so we never reveal whether an email is registered
    res.json({
      success: true,
      message:
        'If an account is registered with this email, a 4-digit verification code has been sent.',
    });
  } catch (err) {
    next(err);
  }
};

export const verifyResetOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const record = await verifyOtpRecord(normalizedEmail, 'reset', otp.trim());
    await query('UPDATE auth_otps SET verified_at = NOW() WHERE id = $1', [
      record.id,
    ]);

    res.json({
      success: true,
      message: 'Verification code confirmed. You may now reset your password.',
    });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const otpRes = await query(
      `SELECT * FROM auth_otps
       WHERE LOWER(email) = $1
         AND purpose = 'reset'
         AND verified_at IS NOT NULL
         AND used_at IS NULL
         AND expires_at > NOW()
       ORDER BY verified_at DESC
       LIMIT 1`,
      [normalizedEmail]
    );

    if (otpRes.rows.length === 0) {
      throw new ApiError(
        400,
        'Password reset session expired or not verified. Please request a new OTP.'
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await query(
      `UPDATE admins
       SET password_hash = $1, token_version = token_version + 1
       WHERE LOWER(email) = $2`,
      [passwordHash, normalizedEmail]
    );

    await query('UPDATE auth_otps SET used_at = NOW() WHERE id = $1', [
      otpRes.rows[0].id,
    ]);

    res.json({
      success: true,
      message: 'Password reset successfully. Please sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
};

export const resendOtp = async (req, res, next) => {
  try {
    const { email, purpose } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const lastOtpRes = await query(
      `SELECT created_at FROM auth_otps
       WHERE LOWER(email) = $1 AND purpose = $2
       ORDER BY created_at DESC
       LIMIT 1`,
      [normalizedEmail, purpose]
    );

    if (lastOtpRes.rows.length > 0) {
      const elapsedSec =
        (Date.now() - new Date(lastOtpRes.rows[0].created_at).getTime()) / 1000;
      if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(RESEND_COOLDOWN_SECONDS - elapsedSec);
        throw new ApiError(429, `Please wait ${wait} seconds before requesting a new code.`);
      }
    }

    const adminRes = await query(
      'SELECT id, is_verified FROM admins WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (purpose === 'register' && adminRes.rows.length > 0 && !adminRes.rows[0].is_verified) {
      await createAndSendOtp(normalizedEmail, 'register');
    } else if (purpose === 'reset' && adminRes.rows.length > 0 && adminRes.rows[0].is_verified) {
      await createAndSendOtp(normalizedEmail, 'reset');
    }

    res.json({
      success: true,
      message: 'A new 4-digit verification code has been sent.',
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, created_at FROM admins WHERE id = $1',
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
