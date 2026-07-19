-- =============================================================================
-- GrievanceHub — PostgreSQL Database Schema
-- SDG 16: Peace, Justice, and Strong Institutions
-- PostgreSQL 16+
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------------
-- 1. Users
-- ---------------------------------------------------------------------------
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    phone           VARCHAR(20),
    role            VARCHAR(20) NOT NULL
                    CHECK (role IN ('citizen', 'officer', 'admin')),
    sector          VARCHAR(50)
                    CHECK (sector IN ('food', 'education', 'roads', 'electricity')),
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT users_officer_sector_required
        CHECK (role != 'officer' OR sector IS NOT NULL)
);

COMMENT ON TABLE users IS 'Citizens, government officers, and administrators';
COMMENT ON COLUMN users.sector IS 'Required when role is officer; maps to complaint category domain';

-- ---------------------------------------------------------------------------
-- 2. Complaint ID sequence registry
--    Supports formatted IDs: [CATEGORY]-[CITY]-[YEAR]-[3-DIGIT-SEQUENCE]
--    e.g. FOOD-DELHI-2026-001
-- ---------------------------------------------------------------------------
CREATE TABLE complaint_id_sequences (
    category        VARCHAR(50) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    year            INTEGER NOT NULL,
    last_sequence   INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (category, city, year)
);

COMMENT ON TABLE complaint_id_sequences IS 'Atomic counter per category/city/year for complaint ID generation';

-- ---------------------------------------------------------------------------
-- 3. Complaints
-- ---------------------------------------------------------------------------
CREATE TABLE complaints (
    id                      VARCHAR(50) PRIMARY KEY,
    citizen_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title                   VARCHAR(150) NOT NULL,
    description             TEXT NOT NULL,
    category                VARCHAR(50) NOT NULL,
    sub_category            VARCHAR(100) NOT NULL,
    status                  VARCHAR(30) NOT NULL DEFAULT 'submitted'
                            CHECK (status IN (
                                'submitted', 'assigned', 'in-progress',
                                'resolved', 'escalated', 'escalated-to-max'
                            )),
    severity                VARCHAR(20) NOT NULL
                            CHECK (severity IN ('minor', 'moderate', 'major', 'critical')),
    urgency                 VARCHAR(20) NOT NULL
                            CHECK (urgency IN ('low', 'medium', 'high', 'emergency')),
    affected_area           VARCHAR(100) NOT NULL,
    time_of_occurrence      TIMESTAMP WITH TIME ZONE NOT NULL,
    frequency               VARCHAR(30) NOT NULL,
    address                 VARCHAR(255) NOT NULL,
    latitude                DOUBLE PRECISION NOT NULL,
    longitude               DOUBLE PRECISION NOT NULL,
    area                    VARCHAR(100),
    city                    VARCHAR(100),
    state                   VARCHAR(100),
    assigned_officer_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    escalation_level        INTEGER NOT NULL DEFAULT 1
                            CHECK (escalation_level BETWEEN 1 AND 4),
    escalation_deadline     TIMESTAMP WITH TIME ZONE,
    current_work_progress   TEXT,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at             TIMESTAMP WITH TIME ZONE
);

COMMENT ON TABLE complaints IS 'Citizen grievances with geo, status, and escalation metadata';
COMMENT ON COLUMN complaints.escalation_level IS '1 = field officer, 4 = senior authority';

-- ---------------------------------------------------------------------------
-- 4. Media attachments (Cloudinary)
-- ---------------------------------------------------------------------------
CREATE TABLE complaint_media (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id    VARCHAR(50) NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    url             VARCHAR(255) NOT NULL,
    public_id       VARCHAR(100),
    file_type       VARCHAR(20) NOT NULL
                    CHECK (file_type IN ('image', 'video')),
    size_bytes      BIGINT NOT NULL,
    uploaded_at     TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE complaint_media IS 'Evidence images/videos linked to complaints';

-- ---------------------------------------------------------------------------
-- 5. Escalation audit history
-- ---------------------------------------------------------------------------
CREATE TABLE escalation_history (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id        VARCHAR(50) NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    from_level          INTEGER NOT NULL,
    to_level            INTEGER NOT NULL,
    from_officer_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    to_officer_id       UUID REFERENCES users(id) ON DELETE SET NULL,
    reason              TEXT NOT NULL,
    escalated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    preserved_work_log  JSONB,

    CHECK (from_level BETWEEN 1 AND 4),
    CHECK (to_level BETWEEN 1 AND 4),
    CHECK (to_level > from_level)
);

COMMENT ON TABLE escalation_history IS 'Immutable log of automatic and manual escalations';
COMMENT ON COLUMN escalation_history.preserved_work_log IS 'JSON snapshot of completed checklist items at escalation time';

-- ---------------------------------------------------------------------------
-- 6. Citizen upvotes
-- ---------------------------------------------------------------------------
CREATE TABLE complaint_votes (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id    VARCHAR(50) NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
    citizen_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    voted_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT unique_complaint_citizen_vote UNIQUE (complaint_id, citizen_id)
);

COMMENT ON TABLE complaint_votes IS 'One vote per citizen per complaint for duplicate awareness';

-- ---------------------------------------------------------------------------
-- Performance indexes
-- ---------------------------------------------------------------------------
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_sector ON users(sector) WHERE role = 'officer';

CREATE INDEX idx_complaints_citizen ON complaints(citizen_id);
CREATE INDEX idx_complaints_assigned_officer ON complaints(assigned_officer_id)
    WHERE assigned_officer_id IS NOT NULL;
CREATE INDEX idx_complaints_category ON complaints(category);
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_created_at ON complaints(created_at DESC);
CREATE INDEX idx_complaints_geo ON complaints(latitude, longitude);
CREATE INDEX idx_complaints_status_deadline ON complaints(status, escalation_deadline)
    WHERE status IN ('submitted', 'assigned', 'in-progress');
CREATE INDEX idx_complaints_category_city ON complaints(category, city);

CREATE INDEX idx_complaint_media_complaint ON complaint_media(complaint_id);
CREATE INDEX idx_escalation_history_complaint ON escalation_history(complaint_id, escalated_at DESC);
CREATE INDEX idx_complaint_votes_complaint ON complaint_votes(complaint_id);

-- Full-text search on title and description (used by GET /complaints?query=)
CREATE INDEX idx_complaints_search ON complaints
    USING gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '')));

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Auto-update users.updated_at on row modification
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- Helper: allocate next complaint sequence and return formatted ID
-- Usage: SELECT generate_complaint_id('food', 'DELHI', 2026);
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION generate_complaint_id(
    p_category VARCHAR(50),
    p_city     VARCHAR(100),
    p_year     INTEGER DEFAULT EXTRACT(YEAR FROM CURRENT_TIMESTAMP)::INTEGER
)
RETURNS VARCHAR(50) AS $$
DECLARE
    v_sequence INTEGER;
    v_category_upper VARCHAR(50);
    v_city_upper   VARCHAR(100);
BEGIN
    v_category_upper := upper(trim(p_category));
    v_city_upper     := upper(trim(p_city));

    INSERT INTO complaint_id_sequences (category, city, year, last_sequence)
    VALUES (v_category_upper, v_city_upper, p_year, 1)
    ON CONFLICT (category, city, year)
    DO UPDATE SET last_sequence = complaint_id_sequences.last_sequence + 1
    RETURNING last_sequence INTO v_sequence;

    RETURN format('%s-%s-%s-%s',
        v_category_upper,
        v_city_upper,
        p_year,
        lpad(v_sequence::TEXT, 3, '0')
    );
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_complaint_id IS
    'Atomically increments sequence and returns ID like FOOD-DELHI-2026-001';
