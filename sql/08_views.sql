-- SEI reusable views

CREATE OR REPLACE VIEW v_trade_relationships AS
SELECT
    s.id AS shipment_id,
    s.shipment_date,
    exporter.id AS exporter_id,
    exporter.name AS exporter_name,
    p.id AS product_id,
    p.name AS product_name,
    buyer.id AS buyer_id,
    buyer.name AS buyer_name,
    destination.name AS destination_country,
    s.quantity,
    s.quantity_unit,
    s.reported_value,
    s.currency,
    s.confidence_score,
    s.is_demo
FROM shipments s
JOIN companies exporter ON exporter.id = s.exporter_company_id
JOIN products p ON p.id = s.product_id
JOIN companies buyer ON buyer.id = s.buyer_company_id
JOIN countries destination ON destination.id = s.destination_country_id;

CREATE OR REPLACE VIEW v_exporter_summary AS
SELECT
    c.id AS exporter_id,
    c.name AS exporter_name,
    COUNT(s.id) AS shipment_count,
    COUNT(DISTINCT s.buyer_company_id) AS buyer_count,
    COUNT(DISTINCT s.destination_country_id) AS destination_count
FROM companies c
JOIN company_roles cr ON cr.company_id = c.id AND cr.role = 'exporter'
LEFT JOIN shipments s ON s.exporter_company_id = c.id
GROUP BY c.id, c.name;

-- Example usage:
-- SELECT * FROM v_trade_relationships ORDER BY shipment_date DESC;
-- SELECT * FROM v_exporter_summary ORDER BY shipment_count DESC;
