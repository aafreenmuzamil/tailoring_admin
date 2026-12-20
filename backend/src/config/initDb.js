import { query } from './db.js';

export const ensureDatabaseInitialized = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      is_verified BOOLEAN NOT NULL DEFAULT TRUE,
      role VARCHAR(50) NOT NULL DEFAULT 'admin',
      token_version INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      CONSTRAINT chk_admins_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$')
    );

    ALTER TABLE admins
      ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS role VARCHAR(50) NOT NULL DEFAULT 'admin',
      ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS auth_otps (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) NOT NULL,
      purpose VARCHAR(30) NOT NULL CHECK (purpose IN ('register', 'reset')),
      otp_hash TEXT NOT NULL,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      verified_at TIMESTAMP WITH TIME ZONE,
      used_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS services (
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      category VARCHAR(100) NOT NULL,
      description TEXT,
      image_url TEXT,
      starting_price NUMERIC(10, 2) CHECK (starting_price IS NULL OR starting_price >= 0),
      estimated_duration VARCHAR(100),
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      is_archived BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS gallery (
      id SERIAL PRIMARY KEY,
      title VARCHAR(150) NOT NULL,
      category VARCHAR(100) NOT NULL,
      description TEXT,
      image_url TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      CONSTRAINT chk_gallery_category CHECK (
        category IN (
          'Bridal Blouse',
          'Aari Embroidery',
          'Hand Embroidery',
          'Saree Designs',
          'Fabric Painting',
          'Other Designs'
        )
      )
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id SERIAL PRIMARY KEY,
      customer_name VARCHAR(150) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      service_id INTEGER REFERENCES services(id) ON DELETE RESTRICT,
      message TEXT,
      status VARCHAR(30) NOT NULL DEFAULT 'New',
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      CONSTRAINT chk_enquiries_status CHECK (status IN ('New', 'Contacted', 'Confirmed', 'Closed'))
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id SERIAL PRIMARY KEY,
      customer_name VARCHAR(150) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      service_id INTEGER REFERENCES services(id) ON DELETE RESTRICT,
      appointment_date DATE NOT NULL,
      appointment_time VARCHAR(30) NOT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'Pending',
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      CONSTRAINT chk_appointments_status CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Completed'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      customer_name VARCHAR(150) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      service_id INTEGER REFERENCES services(id) ON DELETE RESTRICT,
      order_date DATE NOT NULL DEFAULT CURRENT_DATE,
      expected_delivery_date DATE,
      status VARCHAR(30) NOT NULL DEFAULT 'Received',
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      CONSTRAINT chk_orders_status CHECK (status IN ('Received', 'In Progress', 'Ready', 'Delivered'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      customer_name VARCHAR(150) NOT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      feedback TEXT NOT NULL,
      service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );
  `);

  // Seed initial 12 services if none exist
  await query(`
    INSERT INTO services (name, category, description, starting_price, estimated_duration, is_active)
    SELECT v.name, v.category, v.description, v.starting_price, v.estimated_duration, TRUE
    FROM (VALUES
      ('Machine Embroidery', 'Embroidery', 'Precision machine embroidery with intricate motifs for blouses, sarees, and kurtis.', 800.00, '3-5 days'),
      ('Hand Embroidery', 'Embroidery', 'Delicate artisanal hand embroidery crafted with silk threads, beads, and zardosi accents.', 1500.00, '5-7 days'),
      ('Fabric Painting', 'Art & Painting', 'Custom hand-painted floral and traditional motifs on silk, cotton, and organza fabrics.', 1200.00, '4-6 days'),
      ('Saree Tassel Work', 'Saree Services', 'Elegant kuchu and tassel finishing for sarees with silk threads and decorative beads.', 450.00, '1-2 days'),
      ('Bridal Blouse', 'Bridal & Designer', 'Bespoke bridal blouse tailoring with custom fit, padding, and heavy designer finishing.', 2500.00, '7-10 days'),
      ('Saree Pre-Pleating', 'Saree Services', 'Neat box-folding and pre-pleating service for effortless, crisp saree draping.', 500.00, '1-2 days'),
      ('Normal Blouse', 'Blouse Tailoring', 'Classic, comfortable everyday blouse tailoring with clean finishing and perfect fit.', 650.00, '2-3 days'),
      ('Designer Blouse', 'Bridal & Designer', 'Statement designer blouses featuring custom necklines, sleeves, and boutique detailing.', 1600.00, '4-6 days'),
      ('Kids Dress', 'Custom Dresses', 'Custom-stitched ethnic and party wear dresses tailored for comfort and elegance.', 1100.00, '4-5 days'),
      ('Mom & Daughter Dress', 'Custom Dresses', 'Coordinated twinning outfits crafted for special occasions and family celebrations.', 3200.00, '7-10 days'),
      ('Saree Converted Dress', 'Custom Dresses', 'Transform cherished sarees into modern gowns, anarkalis, or Indo-western silhouettes.', 2200.00, '6-8 days'),
      ('Aari Embroidery', 'Embroidery', 'Traditional Aari maggam work with fine chain stitches, zari, stones, and bridal detailing.', 2800.00, '7-12 days')
    ) AS v(name, category, description, starting_price, estimated_duration)
    WHERE NOT EXISTS (SELECT 1 FROM services LIMIT 1);
  `);
};
