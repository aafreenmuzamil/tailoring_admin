-- NiNila - Tailoring and Designs
-- Seed initial 12 boutique services (idempotent)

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
WHERE NOT EXISTS (
    SELECT 1 FROM services s WHERE LOWER(s.name) = LOWER(v.name)
);
