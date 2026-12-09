-- SEI JOIN queries: exporter -> product -> buyer -> destination

-- 1. Full trade relationship evidence
SELECT
    s.id AS shipment_id,
    s.shipment_date,
    exporter.name AS exporter,
    p.name AS product,
    buyer.name AS buyer,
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
JOIN countries destination ON destination.id = s.destination_country_id
ORDER BY s.shipment_date DESC;

-- 2. Products and their categories and HS codes
SELECT p.name AS product, pc.name AS category, h.code AS hs_code, h.description
FROM products p
LEFT JOIN product_categories pc ON pc.id = p.category_id
LEFT JOIN hs_codes h ON h.id = p.hs_code_id
ORDER BY p.name;

-- 3. Companies and their roles
SELECT c.name, cr.role
FROM companies c
JOIN company_roles cr ON cr.company_id = c.id
ORDER BY c.name, cr.role;

-- 4. Shipment source and import batch information
SELECT s.id, s.shipment_date, src.name AS source_name,
       ib.file_name AS imported_from
FROM shipments s
LEFT JOIN shipment_sources src ON src.id = s.source_id
LEFT JOIN import_batches ib ON ib.id = s.import_batch_id
ORDER BY s.shipment_date DESC;
