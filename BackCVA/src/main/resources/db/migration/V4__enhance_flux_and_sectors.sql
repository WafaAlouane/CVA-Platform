-- V3: Enhanced Flux model and proper sector tables
-- CVA Platform - IPCC/CCNUCC/BTR compliance improvements

-- =====================================================
-- 1. CREATE IPCC SECTORS TABLE (regulatory classification)
-- =====================================================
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

-- =====================================================
-- 2. CREATE ACTIVITY SECTORS TABLE (economic classification L2)
-- =====================================================
CREATE TABLE IF NOT EXISTS activity_sectors (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 3. ENHANCE FLUX TABLE
-- =====================================================

-- Add ipcc_sector_id column to flux if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'flux' AND column_name = 'ipcc_sector_id') THEN
        ALTER TABLE flux ADD COLUMN ipcc_sector_id BIGINT;
    END IF;
END $$;

-- Add ventilation requirement flags to flux
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'flux' AND column_name = 'requires_l1') THEN
        ALTER TABLE flux ADD COLUMN requires_l1 BOOLEAN NOT NULL DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'flux' AND column_name = 'requires_l2') THEN
        ALTER TABLE flux ADD COLUMN requires_l2 BOOLEAN NOT NULL DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'flux' AND column_name = 'requires_l3') THEN
        ALTER TABLE flux ADD COLUMN requires_l3 BOOLEAN NOT NULL DEFAULT false;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'flux' AND column_name = 'requires_l4') THEN
        ALTER TABLE flux ADD COLUMN requires_l4 BOOLEAN NOT NULL DEFAULT false;
    END IF;
END $$;

-- =====================================================
-- 4. SEED IPCC SECTORS (5 official categories)
-- =====================================================
INSERT INTO ipcc_sectors (code, name, name_fr, description, active) VALUES
('1', 'Energy', 'Énergie', 'Combustion de carburants et émissions fugitives provenant des combustibles', true),
('2', 'IPPU', 'PIUP', 'Procédés industriels et utilisation des produits (émissions non énergétiques)', true),
('3', 'Agriculture', 'Agriculture', 'Émissions provenant des activités agricoles', true),
('4', 'LULUCF', 'UTCATF', 'Utilisation des terres, changement d''affectation des terres et foresterie', true),
('5', 'Waste', 'Déchets', 'Émissions provenant de l''élimination et du traitement des déchets', true)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    name_fr = EXCLUDED.name_fr,
    description = EXCLUDED.description;

-- =====================================================
-- 5. SEED ACTIVITY SECTORS (economic categories L2)
-- =====================================================
INSERT INTO activity_sectors (code, name, description, active) VALUES
('INDUSTRY', 'Industrie', 'Secteur industriel manufacturier et extractif', true),
('TRANSPORT', 'Transport', 'Transport routier, ferroviaire, maritime et aérien', true),
('BUILDINGS', 'Bâtiment', 'Bâtiments résidentiels et tertiaires', true),
('AGRICULTURE', 'Agriculture', 'Activités agricoles et élevage', true),
('WASTE', 'Déchets', 'Gestion et traitement des déchets', true)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- =====================================================
-- 6. UPDATE EXISTING FLUX WITH IPCC SECTOR
-- =====================================================

-- Map existing flux to Energy sector by default
UPDATE flux SET ipcc_sector_id = (SELECT id FROM ipcc_sectors WHERE code = '1')
WHERE ipcc_sector_id IS NULL;

-- Now add the foreign key constraint
ALTER TABLE flux DROP CONSTRAINT IF EXISTS fk_flux_ipcc_sector;
ALTER TABLE flux ADD CONSTRAINT fk_flux_ipcc_sector 
    FOREIGN KEY (ipcc_sector_id) REFERENCES ipcc_sectors(id);

-- Make ipcc_sector_id NOT NULL (all flux must have an IPCC sector)
DO $$
BEGIN
    -- Only alter if the column is currently nullable
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'flux' 
               AND column_name = 'ipcc_sector_id' 
               AND is_nullable = 'YES') THEN
        -- Ensure all existing rows have a value before making NOT NULL
        UPDATE flux SET ipcc_sector_id = (SELECT id FROM ipcc_sectors WHERE code = '1')
        WHERE ipcc_sector_id IS NULL;
        
        ALTER TABLE flux ALTER COLUMN ipcc_sector_id SET NOT NULL;
    END IF;
END $$;

-- =====================================================
-- 7. UPDATE VENTILATION_LINES to reference activity_sectors
-- =====================================================

-- Add activity_sector_id column if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'ventilation_lines' AND column_name = 'activity_sector_id') THEN
        ALTER TABLE ventilation_lines ADD COLUMN activity_sector_id BIGINT;
        ALTER TABLE ventilation_lines ADD CONSTRAINT fk_ventilation_activity_sector
            FOREIGN KEY (activity_sector_id) REFERENCES activity_sectors(id);
    END IF;
END $$;

-- =====================================================
-- 8. ADD INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_flux_ipcc_sector ON flux(ipcc_sector_id);
CREATE INDEX IF NOT EXISTS idx_ipcc_sector_code ON ipcc_sectors(code);
CREATE INDEX IF NOT EXISTS idx_activity_sector_code ON activity_sectors(code);
CREATE INDEX IF NOT EXISTS idx_ventilation_activity_sector ON ventilation_lines(activity_sector_id);

-- =====================================================
-- 9. ADD TRIGGERS FOR updated_at
-- =====================================================
DROP TRIGGER IF EXISTS update_ipcc_sectors_updated_at ON ipcc_sectors;
CREATE TRIGGER update_ipcc_sectors_updated_at BEFORE UPDATE ON ipcc_sectors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_activity_sectors_updated_at ON activity_sectors;
CREATE TRIGGER update_activity_sectors_updated_at BEFORE UPDATE ON activity_sectors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 10. COMMENTS
-- =====================================================
COMMENT ON TABLE ipcc_sectors IS 'Secteurs IPCC/GIEC officiels pour la classification réglementaire BTR/CCNUCC';
COMMENT ON TABLE activity_sectors IS 'Secteurs d''activité économique pour la ventilation L2';
COMMENT ON COLUMN flux.ipcc_sector_id IS 'Secteur IPCC obligatoire pour la conformité BTR';
COMMENT ON COLUMN flux.requires_l1 IS 'Si true, la ventilation territoriale (L1) est obligatoire';
COMMENT ON COLUMN flux.requires_l2 IS 'Si true, la ventilation sectorielle (L2) est obligatoire';
COMMENT ON COLUMN flux.requires_l3 IS 'Si true, la ventilation technologique (L3) est obligatoire';
COMMENT ON COLUMN flux.requires_l4 IS 'Si true, la ventilation par installation (L4) est obligatoire';
