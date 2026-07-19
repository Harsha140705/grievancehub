-- =============================================================================
-- GrievanceHub — Seed Data
-- Run after schema.sql
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Escalation officer roster (food sector — used by EscalationScheduler)
-- Level 1: Dr. Rajesh Kumar
-- Level 2: Ms. Priya Sharma
-- Level 3: Mr. Amit Singh
-- Level 4: Dr. Sunita Verma
--
-- Default password for all seed accounts: Password@123
-- BCrypt hash (strength 12) — replace in production
-- Hash: $2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK
-- ---------------------------------------------------------------------------

-- Fixed UUIDs allow stable references across environments and tests
INSERT INTO users (id, name, email, password_hash, phone, role, sector) VALUES
(
    'a1000001-0000-4000-8000-000000000001',
    'Dr. Rajesh Kumar',
    'rajesh.kumar@food.gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876500001',
    'officer',
    'food'
),
(
    'a1000002-0000-4000-8000-000000000002',
    'Ms. Priya Sharma',
    'priya.sharma@food.gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876500002',
    'officer',
    'food'
),
(
    'a1000003-0000-4000-8000-000000000003',
    'Mr. Amit Singh',
    'amit.singh@food.gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876500003',
    'officer',
    'food'
),
(
    'a1000004-0000-4000-8000-000000000004',
    'Dr. Sunita Verma',
    'sunita.verma@food.gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876500004',
    'officer',
    'food'
);

-- System administrator
INSERT INTO users (id, name, email, password_hash, phone, role, sector) VALUES
(
    'b1000001-0000-4000-8000-000000000001',
    'System Administrator',
    'admin@grievancehub.gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876500000',
    'admin',
    NULL
);

-- Demo citizen account
INSERT INTO users (id, name, email, password_hash, phone, role, sector) VALUES
(
    'c1000001-0000-4000-8000-000000000001',
    'Demo Citizen',
    'citizen@example.com',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876510001',
    'citizen',
    NULL
);

-- Officers for other sectors (optional — enables multi-sector assignment later)
INSERT INTO users (id, name, email, password_hash, phone, role, sector) VALUES
(
    'a2000001-0000-4000-8000-000000000001',
    'Education Officer L1',
    'education.l1@gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876600001',
    'officer',
    'education'
),
(
    'a3000001-0000-4000-8000-000000000001',
    'Roads Officer L1',
    'roads.l1@gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876700001',
    'officer',
    'roads'
),
(
    'a4000001-0000-4000-8000-000000000001',
    'Electricity Officer L1',
    'electricity.l1@gov.in',
    '$2b$12$hO0epPZE3y.j7AhWUspi4.d1qRpGKoBi2AxhmnDN.x3uwNji7U1HK',
    '+91-9876800001',
    'officer',
    'electricity'
);

-- ---------------------------------------------------------------------------
-- Escalation level mapping view (food sector)
-- Backend EscalationService can query this for officer lookup by level
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_food_escalation_officers AS
SELECT
    u.id,
    u.name,
    u.email,
    u.phone,
    CASE u.email
        WHEN 'rajesh.kumar@food.gov.in'   THEN 1
        WHEN 'priya.sharma@food.gov.in'   THEN 2
        WHEN 'amit.singh@food.gov.in'     THEN 3
        WHEN 'sunita.verma@food.gov.in'   THEN 4
    END AS escalation_level
FROM users u
WHERE u.role = 'officer'
  AND u.sector = 'food'
  AND u.email IN (
      'rajesh.kumar@food.gov.in',
      'priya.sharma@food.gov.in',
      'amit.singh@food.gov.in',
      'sunita.verma@food.gov.in'
  )
ORDER BY escalation_level;

COMMENT ON VIEW v_food_escalation_officers IS
    'Maps food-sector officers to escalation levels 1–4 for the scheduled engine';
