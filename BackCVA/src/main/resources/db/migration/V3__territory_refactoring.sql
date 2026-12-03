-- Migration script for Territory refactoring
-- Run this AFTER the initial schema if updating an existing database

-- =====================================================
-- 1. Add new columns to territories table
-- =====================================================

-- Add superficie column if not exists
ALTER TABLE territories ADD COLUMN IF NOT EXISTS superficie DOUBLE PRECISION;

-- Add population column if not exists
ALTER TABLE territories ADD COLUMN IF NOT EXISTS population INTEGER;

-- Add nb_communes column if not exists (for regions)
ALTER TABLE territories ADD COLUMN IF NOT EXISTS nb_communes INTEGER;

-- =====================================================
-- 2. Add country_id to users table
-- =====================================================

-- Add country_id column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS country_id BIGINT;

-- Ensure Tunisia country exists BEFORE any FK is added
INSERT INTO territories (code, name, type, description, created_at, updated_at)
SELECT 'TN', 'Tunisie', 'COUNTRY', 'Republic of Tunisia', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM territories WHERE code = 'TN');

-- If users.country_id has legacy values that don't match territories(id), fix them
-- Prefer mapping legacy "1" to the Tunisia row when possible, otherwise set to NULL.
UPDATE users
SET country_id = (SELECT id FROM territories WHERE code = 'TN')
WHERE country_id = 1
    AND EXISTS (SELECT 1 FROM territories WHERE code = 'TN');

UPDATE users
SET country_id = NULL
WHERE country_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM territories t WHERE t.id = users.country_id);

-- Add foreign key constraint (territories table must exist)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_users_country'
    ) THEN
        ALTER TABLE users 
        ADD CONSTRAINT fk_users_country 
        FOREIGN KEY (country_id) 
        REFERENCES territories(id) 
        ON DELETE SET NULL;
    END IF;
END $$;

-- =====================================================
-- 3. Create indexes for performance
-- =====================================================

-- Index for type queries
CREATE INDEX IF NOT EXISTS idx_territories_type ON territories(type);

-- Index for parent lookups (hierarchy)
CREATE INDEX IF NOT EXISTS idx_territories_parent ON territories(parent_id);

-- Index for user country lookups
CREATE INDEX IF NOT EXISTS idx_users_country ON users(country_id);

-- =====================================================
-- 4. Comments
-- =====================================================

COMMENT ON TABLE territories IS 'Hierarchical territorial structure (COUNTRY -> REGION -> COMMUNE). Seeded from CSV, not manually created.';
COMMENT ON COLUMN territories.superficie IS 'Surface area in km2';
COMMENT ON COLUMN territories.population IS 'Population count';
COMMENT ON COLUMN territories.nb_communes IS 'Number of communes (for REGION type only)';
COMMENT ON COLUMN users.country_id IS 'Reference to user country - determines visible territories';

-- =====================================================
-- 5. Clean up any existing duplicate territory codes
-- =====================================================

-- This ensures idempotent seeding
-- Delete duplicates keeping only the first occurrence
DELETE FROM territories t1
USING territories t2
WHERE t1.id > t2.id AND t1.code = t2.code;

-- =====================================================
-- 6. Seed initial Tunisia country (idempotent)
-- =====================================================

-- (Moved earlier) Ensure Tunisia exists before FK creation
