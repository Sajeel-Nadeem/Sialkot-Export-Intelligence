-- SEI PostgreSQL stored function examples
-- These functions are optional SQL-side reporting helpers.

CREATE OR REPLACE FUNCTION sei_shipment_count_for_exporter(p_exporter_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
AS $$
    SELECT COUNT(*)
    FROM shipments
    WHERE exporter_company_id = p_exporter_id;
$$;

CREATE OR REPLACE FUNCTION sei_destination_count_for_exporter(p_exporter_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
AS $$
    SELECT COUNT(DISTINCT destination_country_id)
    FROM shipments
    WHERE exporter_company_id = p_exporter_id;
$$;

-- Example:
-- SELECT sei_shipment_count_for_exporter('PUT-EXPORTER-UUID-HERE');
