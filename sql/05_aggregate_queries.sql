-- SEI aggregate queries: COUNT, SUM, AVG, GROUP BY, HAVING

-- 1. Shipment count and reported value by destination
SELECT c.name AS destination,
       COUNT(*) AS shipment_count,
       SUM(s.reported_value) AS total_reported_value
FROM shipments s
JOIN countries c ON c.id = s.destination_country_id
GROUP BY c.name
ORDER BY shipment_count DESC;

-- 2. Exporter activity
SELECT exporter.name AS exporter,
       COUNT(*) AS shipment_count,
       COUNT(DISTINCT s.buyer_company_id) AS distinct_buyers,
       SUM(s.reported_value) AS total_reported_value
FROM shipments s
JOIN companies exporter ON exporter.id = s.exporter_company_id
GROUP BY exporter.id, exporter.name
HAVING COUNT(*) >= 1
ORDER BY shipment_count DESC;

-- 3. Popular products by number of shipments
SELECT p.name AS product, COUNT(*) AS shipment_count,
       SUM(s.quantity) AS total_quantity
FROM shipments s
JOIN products p ON p.id = s.product_id
GROUP BY p.id, p.name
ORDER BY shipment_count DESC;

-- 4. Monthly shipment activity
SELECT DATE_TRUNC('month', shipment_date)::date AS shipment_month,
       COUNT(*) AS shipment_count
FROM shipments
GROUP BY DATE_TRUNC('month', shipment_date)
ORDER BY shipment_month;
