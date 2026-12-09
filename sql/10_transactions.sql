-- SEI transaction example
-- Demonstrates atomicity: either all statements commit, or none do.
-- This is a teaching example; replace UUID placeholders with real IDs.

BEGIN;

-- Example: create an import batch
INSERT INTO import_batches (file_name, total_rows, successful_rows, failed_rows, status)
VALUES ('teaching-example.csv', 0, 0, 0, 'processing')
RETURNING id;

-- Put related staging/record inserts here, using the returned batch UUID.
-- If every operation succeeds:
COMMIT;

-- If an operation fails before COMMIT, use ROLLBACK instead.
-- ROLLBACK;
