-- SEI reference data examples
-- Safe to run more than once for countries because ISO2 is unique.
-- These are reference country records, not shipment/customer evidence.

INSERT INTO countries (name, iso2, iso3, region)
VALUES
  ('Pakistan', 'PK', 'PAK', 'South Asia'),
  ('United States', 'US', 'USA', 'North America'),
  ('United Kingdom', 'GB', 'GBR', 'Europe'),
  ('Germany', 'DE', 'DEU', 'Europe'),
  ('United Arab Emirates', 'AE', 'ARE', 'Middle East')
ON CONFLICT (iso2) DO NOTHING;

-- Example product categories; adjust to your actual taxonomy.
INSERT INTO product_categories (name, slug, description)
VALUES
  ('Sports Gloves', 'sports-gloves', 'Gloves used in sports and outdoor activities'),
  ('Protective Equipment', 'protective-equipment', 'Protective sports equipment')
ON CONFLICT (slug) DO NOTHING;
