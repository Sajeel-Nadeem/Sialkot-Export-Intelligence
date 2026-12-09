-- SEI CRUD examples
-- These are templates. Replace example values/UUIDs before running.
-- INSERT example creates a demo company and returns its generated UUID.
INSERT INTO companies (name, normalized_name, city, company_type, is_demo)
VALUES ('Example Demo Sports Ltd', 'example demo sports ltd', 'Sialkot', 'manufacturer', TRUE)
RETURNING id, name;

-- SELECT
SELECT id, name, city
FROM companies
WHERE is_demo = TRUE
ORDER BY created_at DESC;

-- UPDATE (use the returned UUID from the INSERT above)
-- UPDATE companies
-- SET city = 'Lahore', updated_at = NOW()
-- WHERE id = 'PUT-UUID-HERE';

-- DELETE example is intentionally commented out to prevent accidental data loss.
-- DELETE FROM companies WHERE id = 'PUT-UUID-HERE';
