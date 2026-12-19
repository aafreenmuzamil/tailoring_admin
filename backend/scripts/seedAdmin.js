import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import pool, { query } from '../src/config/db.js';

dotenv.config();

const ADMIN_NAME = process.env.ADMIN_NAME || 'NiNila Admin';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@ninila.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'NiNila@2026!';

const seedAdmin = async () => {
  try {
    const existing = await query(
      'SELECT id, email FROM admins WHERE LOWER(email) = LOWER($1)',
      [ADMIN_EMAIL]
    );

    if (existing.rows.length > 0) {
      console.log(`Admin account already exists for ${ADMIN_EMAIL}`);
      return;
    }

    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, saltRounds);

    const result = await query(
      `INSERT INTO admins (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [ADMIN_NAME, ADMIN_EMAIL, passwordHash]
    );

    console.log('Initial administrator created successfully:');
    console.log(`  ID:    ${result.rows[0].id}`);
    console.log(`  Name:  ${result.rows[0].name}`);
    console.log(`  Email: ${result.rows[0].email}`);
  } catch (err) {
    console.error('Failed to seed admin account:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

seedAdmin();
