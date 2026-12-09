-- SEI subqueries and Common Table Expressions (CTEs)

-- 1. Companies that appear as buyers in at least one shipment
SELECT c.id, c.name
FROM companies c
WHERE EXISTS (
    SELECT 1
    FROM shipments s
    WHERE s.buyer_company_id = c.id
)
ORDER BY c.name;

-- 2. Shipments whose reported value is above the overall average
SELECT id, shipment_date, reported_value, currency
FROM shipments
WHERE reported_value > (SELECT AVG(reported_value) FROM shipments)
ORDER BY reported_value DESC;

-- 3. CTE: top destinations by shipment volume
WITH destination_totals AS (
    SELECT destination_country_id, COUNT(*) AS shipment_count
    FROM shipments
    GROUP BY destination_country_id
)
SELECT c.name, dt.shipment_count
FROM destination_totals dt
JOIN countries c ON c.id = dt.destination_country_id
ORDER BY dt.shipment_count DESC;

-- 4. Companies that have not yet been linked to a shipment
SELECT c.id, c.name
FROM companies c
WHERE NOT EXISTS (
    SELECT 1 FROM shipments s
    WHERE s.exporter_company_id = c.id OR s.buyer_company_id = c.id
)
ORDER BY c.name;
