import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import pool, { query } from '../src/config/db.js';

dotenv.config();

const emailArg = process.argv[2] || process.env.ADMIN_EMAIL;
const newPasswordArg = process.argv[3] || process.env.ADMIN_NEW_PASSWORD;

const resetAdminPassword = async () => {
  try {
    if (!emailArg || !newPasswordArg) {
      console.error('Usage: node scripts/resetAdminPassword.js <admin_email> <new_password>');
      process.exitCode = 1;
      return;
    }

    if (newPasswordArg.length < 8) {
      console.error('Error: New password must be at least 8 characters long.');
      process.exitCode = 1;
      return;
    }

    const normalizedEmail = emailArg.trim().toLowerCase();
    const existing = await query(
      'SELECT id, email FROM admins WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (existing.rows.length === 0) {
      console.error(`No admin account found for ${normalizedEmail}`);
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(newPasswordArg, 12);
    await query(
      'UPDATE admins SET password_hash = $1 WHERE id = $2',
      [passwordHash, existing.rows[0].id]
    );

    console.log(`Password updated successfully for admin: ${existing.rows[0].email}`);
  } catch (err) {
    console.error('Failed to reset admin password:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

resetAdminPassword();
