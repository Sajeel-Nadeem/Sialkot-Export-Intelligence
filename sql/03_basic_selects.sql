-- SEI basic SELECT queries

-- 1. List companies
SELECT id, name, city, email, phone, is_verified, is_demo
FROM companies
ORDER BY name;

-- 2. List buyers using the company_roles relationship
SELECT c.id, c.name, c.city, co.name AS country
FROM companies c
JOIN company_roles cr ON cr.company_id = c.id
LEFT JOIN countries co ON co.id = c.country_id
WHERE cr.role = 'buyer'
ORDER BY c.name;

-- 3. List shipments in newest-first order
SELECT id, shipment_date, quantity, quantity_unit, reported_value, currency, is_demo
FROM shipments
ORDER BY shipment_date DESC
LIMIT 50;

-- 4. Search companies by partial name
SELECT id, name, city
FROM companies
WHERE name ILIKE '%sports%'
ORDER BY name;
