-- Migration script for two-sector-type refactoring
-- Run this script to add IPCC sectors and Activity sectors tables
-- and update existing tables with new columns

-- =====================================================
-- 1. CREATE NEW TABLES
-- =====================================================

-- Table: ipcc_sectors (UNFCCC regulatory categories for Flux classification)
CREATE TABLE IF NOT EXISTS ipcc_sectors (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    name_fr VARCHAR(100),
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE ipcc_sectors IS 'Secteurs IPCC/GIEC - 5 catégories officielles CCNUCC pour inventaire réglementaire BTR';

-- Table: activity_sectors (Economic/final-use sectors for L2 ventilation)
CREATE TABLE IF NOT EXISTS activity_sectors (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE activity_sectors IS 'Secteurs d''activité - secteurs économiques/usage final pour ventilation L2';

-- =====================================================
-- 2. ADD NEW COLUMNS TO EXISTING TABLES
-- =====================================================

-- Add ipcc_sector_id to flux table
ALTER TABLE flux ADD COLUMN IF NOT EXISTS ipcc_sector_id BIGINT REFERENCES ipcc_sectors(id) ON DELETE SET NULL;

-- Add activity_sector_id to ventilation_lines table (rename from sector_id)
ALTER TABLE ventilation_lines ADD COLUMN IF NOT EXISTS activity_sector_id BIGINT REFERENCES activity_sectors(id) ON DELETE CASCADE;

-- Add activity_sector_id to technologies table (old column was sector_id)
ALTER TABLE technologies ADD COLUMN IF NOT EXISTS activity_sector_id BIGINT REFERENCES activity_sectors(id) ON DELETE CASCADE;

-- =====================================================
-- 3. CREATE INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_ipcc_sectors_code ON ipcc_sectors(code);
CREATE INDEX IF NOT EXISTS idx_activity_sectors_code ON activity_sectors(code);
CREATE INDEX IF NOT EXISTS idx_flux_ipcc_sector ON flux(ipcc_sector_id);
CREATE INDEX IF NOT EXISTS idx_ventilation_lines_activity_sector ON ventilation_lines(activity_sector_id);
CREATE INDEX IF NOT EXISTS idx_technologies_activity_sector ON technologies(activity_sector_id);

-- =====================================================
-- 4. CREATE TRIGGERS FOR updated_at
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_ipcc_sectors_updated_at ON ipcc_sectors;
CREATE TRIGGER update_ipcc_sectors_updated_at BEFORE UPDATE ON ipcc_sectors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_activity_sectors_updated_at ON activity_sectors;
CREATE TRIGGER update_activity_sectors_updated_at BEFORE UPDATE ON activity_sectors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 5. UPDATE ventilation_lines CHECK CONSTRAINT
-- =====================================================

-- Drop old constraint if exists and recreate with new column name
ALTER TABLE ventilation_lines DROP CONSTRAINT IF EXISTS chk_reference_integrity;

ALTER TABLE ventilation_lines ADD CONSTRAINT chk_reference_integrity CHECK (
    (dimension = 'TERRITORY' AND territory_id IS NOT NULL AND activity_sector_id IS NULL AND technology_id IS NULL) OR
    (dimension = 'SECTOR' AND activity_sector_id IS NOT NULL AND territory_id IS NULL AND technology_id IS NULL) OR
    (dimension = 'TECHNOLOGY' AND technology_id IS NOT NULL AND territory_id IS NULL AND activity_sector_id IS NULL)
);

-- Drop old unique constraint and recreate
ALTER TABLE ventilation_lines DROP CONSTRAINT IF EXISTS uk_ventilation_sector;
ALTER TABLE ventilation_lines ADD CONSTRAINT uk_ventilation_activity_sector 
    UNIQUE (activity_data_id, dimension, activity_sector_id);

-- =====================================================
-- MIGRATION NOTE:
-- The SectorSeeder will automatically populate both tables at application startup
-- =====================================================

SELECT 'Migration completed successfully. Run the application to seed IPCC and Activity sectors.' AS result;
