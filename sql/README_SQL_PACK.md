# Sialkot Export Intelligence (SEI) — SQL Pack

This pack adds a visible, organized set of PostgreSQL `.sql` scripts for database coursework, demonstrations, and manual analysis.

## Files
1. `01_create_schema.sql` — schema migration copied from the uploaded project's Drizzle migration.
2. `02_reference_data.sql` — idempotent country/category reference examples.
3. `03_basic_selects.sql` — SELECT, filtering, sorting.
4. `04_joins_and_trade_relationships.sql` — multi-table joins.
5. `05_aggregate_queries.sql` — COUNT, SUM, AVG, GROUP BY, HAVING.
6. `06_subqueries_and_ctes.sql` — EXISTS, scalar subqueries, CTEs.
7. `07_crud_operations.sql` — INSERT, SELECT, UPDATE, DELETE examples (destructive example commented).
8. `08_views.sql` — reusable reporting views.
9. `09_indexes_and_performance.sql` — optional indexes and EXPLAIN.
10. `10_transactions.sql` — BEGIN/COMMIT/ROLLBACK teaching example.
11. `11_import_quality_checks.sql` — import monitoring and data-quality checks.
12. `12_buyer_leads_and_saved_data.sql` — saved companies and buyer lead lists.
13. `13_stored_functions.sql` — PostgreSQL SQL-language reporting functions.
14. `14_triggers_and_audit.sql` — updated_at trigger and audit example.

## Important
- These scripts target **PostgreSQL / Supabase**, not MySQL.
- `01_create_schema.sql` is for a fresh/empty database. Do not run it on the already-migrated production/demo database.
- `02_reference_data.sql` inserts example country/category reference rows only.
- The CRUD and transaction files contain teaching templates. Replace UUID placeholders before running.
- `08_views.sql`, `13_stored_functions.sql`, and `14_triggers_and_audit.sql` add optional database objects. They are not automatically wired into the current Next.js application.
- The extra query files are for SQL coursework/demo and manual analysis. They do not mean the app currently calls every query.
- No fake shipment/customer/exporter data is included. Do not treat demo rows as verified trade evidence.
