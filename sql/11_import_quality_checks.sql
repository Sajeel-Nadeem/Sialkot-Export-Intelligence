-- SEI data-quality and import monitoring queries

-- 1. Import batch success/failure summary
SELECT id, file_name, total_rows, successful_rows, failed_rows, status, created_at
FROM import_batches
ORDER BY created_at DESC;

-- 2. Staging rows with validation errors
SELECT id, import_batch_id, row_number, raw_data, validation_errors, status
FROM import_staging_records
WHERE status = 'invalid'
ORDER BY import_batch_id, row_number;

-- 3. Check demo vs non-demo shipment counts
SELECT is_demo, COUNT(*) AS shipment_count
FROM shipments
GROUP BY is_demo
ORDER BY is_demo;

-- 4. Find records missing optional source/confidence information
SELECT id, shipment_date, source_id, confidence_score
FROM shipments
WHERE source_id IS NULL OR confidence_score IS NULL
ORDER BY shipment_date DESC;
