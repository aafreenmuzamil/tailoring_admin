import dotenv from 'dotenv';
import pool, { query } from '../src/config/db.js';
import { ensureDatabaseInitialized } from '../src/config/initDb.js';

dotenv.config();

const run = async () => {
  try {
    const info = await query(
      'SELECT current_database(), current_schema(), current_user'
    );
    console.log('Database Info:', info.rows[0]);

    const before = await query(
      "SELECT table_schema, table_name FROM information_schema.tables WHERE table_name ILIKE 'admins'"
    );
    console.log('Admins table before migration:', before.rows);

    await ensureDatabaseInitialized();

    const after = await query(
      "SELECT table_schema, table_name FROM information_schema.tables WHERE table_name ILIKE 'admins'"
    );
    console.log('Admins table after migration:', after.rows);

    const cols = await query(
      "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'admins' ORDER BY ordinal_position"
    );
    console.log('Admins columns:', cols.rows);
  } catch (err) {
    console.error('Migration error:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

run();
