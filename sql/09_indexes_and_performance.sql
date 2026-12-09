-- SEI query-performance examples
-- The original schema already creates indexes for common lookup/filter columns.
-- These additional indexes are optional; check existing indexes before applying.

CREATE INDEX IF NOT EXISTS shipments_currency_date_idx
    ON shipments (currency, shipment_date);

CREATE INDEX IF NOT EXISTS companies_city_country_idx
    ON companies (city, country_id);

CREATE INDEX IF NOT EXISTS shipments_demo_date_idx
    ON shipments (is_demo, shipment_date);

-- Inspect a query plan:
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, shipment_date, reported_value
FROM shipments
WHERE destination_country_id = (
    SELECT id FROM countries WHERE iso2 = 'GB'
)
ORDER BY shipment_date DESC;
