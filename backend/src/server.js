import dotenv from 'dotenv';
import app from './app.js';
import { testConnection } from './config/db.js';
import { ensureDatabaseInitialized } from './config/initDb.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await testConnection();
    console.log('Connected to PostgreSQL database successfully.');
    await ensureDatabaseInitialized();
    console.log('Database tables verified/initialized.');
  } catch (err) {
    console.error('WARNING: Database initialization error:', err.message);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NiNila Backend Server running on http://0.0.0.0:${PORT}`);
  });
};

startServer();
