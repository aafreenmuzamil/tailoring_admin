# NiNila – Tailoring and Designs (Admin Dashboard)

Full-stack Admin Dashboard for **NiNila – Tailoring and Designs**, built with React, Vite, Node.js, Express.js, and PostgreSQL.

## Project Structure

- `frontend/` — React + Vite Admin Dashboard UI
- `backend/` — Node.js + Express REST API (ES Modules)
- `database/` — PostgreSQL `schema.sql`, `seed.sql`, and `migrations/`

## Quick Start

### 1. Database Setup
1. Create a PostgreSQL database named `ninila_db`.
2. Run `database/schema.sql` to create tables, constraints, and indexes.
3. Run `database/seed.sql` to seed the 12 initial NiNila services.

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Update DATABASE_URL and JWT_SECRET in .env
npm install
node scripts/seedAdmin.js
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
