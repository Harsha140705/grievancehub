-- =============================================================================
-- GrievanceHub — Teardown Script (development / reset only)
-- Drops all application objects in dependency-safe order
-- =============================================================================

\set ON_ERROR_STOP on

DROP VIEW IF EXISTS v_food_escalation_officers;

DROP TABLE IF EXISTS complaint_votes CASCADE;
DROP TABLE IF EXISTS escalation_history CASCADE;
DROP TABLE IF EXISTS complaint_media CASCADE;
DROP TABLE IF EXISTS complaints CASCADE;
DROP TABLE IF EXISTS complaint_id_sequences CASCADE;
DROP TABLE IF EXISTS users CASCADE;

DROP FUNCTION IF EXISTS generate_complaint_id(VARCHAR, VARCHAR, INTEGER);
DROP FUNCTION IF EXISTS set_updated_at();

\echo '>>> GrievanceHub schema dropped.'
