-- SEI PostgreSQL trigger example
-- Optional trigger to maintain companies.updated_at when a row is updated.
-- The application currently also sets updated_at in its update logic.

CREATE OR REPLACE FUNCTION sei_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_companies_updated_at ON companies;

CREATE TRIGGER trg_companies_updated_at
BEFORE UPDATE ON companies
FOR EACH ROW
EXECUTE FUNCTION sei_set_updated_at();

-- Audit log example (requires an existing user UUID or NULL).
-- INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
-- VALUES (NULL, 'manual_review', 'company', 'PUT-COMPANY-UUID-HERE',
--         '{"note":"Reviewed company record"}'::jsonb);
