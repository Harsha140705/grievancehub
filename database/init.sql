-- =============================================================================
-- GrievanceHub — Full Database Initialization
-- Executes schema creation followed by seed data
--
-- Usage (psql):
--   psql -U postgres -d grievancehub -f init.sql
--
-- Or from project root with Docker:
--   docker exec -i grievancehub-db psql -U grievancehub -d grievancehub < database/init.sql
-- =============================================================================

\set ON_ERROR_STOP on

\echo '>>> Creating GrievanceHub schema...'
\ir schema.sql

\echo '>>> Loading seed data...'
\ir seed.sql

\echo '>>> GrievanceHub database initialized successfully.'
