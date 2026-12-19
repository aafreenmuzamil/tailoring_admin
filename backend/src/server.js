import dotenv from 'dotenv';
import app from './app.js';
import { testConnection } from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await testConnection();
    console.log('Connected to PostgreSQL database successfully.');
  } catch (err) {
    console.error('WARNING: Could not connect to PostgreSQL on startup:', err.message);
    console.error('Ensure DATABASE_URL is configured and PostgreSQL is running.');
  }

  app.listen(PORT, () => {
    console.log(`NiNila Backend Server running on http://localhost:${PORT}`);
  });
};

startServer();
