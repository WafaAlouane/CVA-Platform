-- Script d'initialisation de la base de données CVA Platform
-- PostgreSQL 14+

-- =====================================================
-- 1. CRÉATION DES TABLES
-- =====================================================

-- Table: organizations
CREATE TABLE IF NOT EXISTS organizations (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    acronym VARCHAR(50),
    type VARCHAR(100),
    address TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: users
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('SUPERADMIN', 'PFN', 'PFS', 'ACTOR_A', 'ACTOR_B', 'ACTOR_C')),
    active BOOLEAN NOT NULL DEFAULT true,
    phone VARCHAR(20),
    organization_id BIGINT REFERENCES organizations(id) ON DELETE SET NULL,
    country_id BIGINT,  -- Reference to territory (COUNTRY type) - determines visible territories
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: territories (hierarchical: COUNTRY -> REGION -> COMMUNE)
-- Territories are NOT manually created - they are seeded from official CSV data
CREATE TABLE IF NOT EXISTS territories (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('COUNTRY', 'REGION', 'COMMUNE')),
    parent_id BIGINT REFERENCES territories(id) ON DELETE SET NULL,
    superficie DOUBLE PRECISION,  -- Surface area (km2)
    population INTEGER,           -- Population count
    nb_communes INTEGER,          -- Number of communes (for regions)
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: sectors
CREATE TABLE IF NOT EXISTS sectors (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: technologies
CREATE TABLE IF NOT EXISTS technologies (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    sector_id BIGINT NOT NULL REFERENCES sectors(id) ON DELETE CASCADE,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: flux
CREATE TABLE IF NOT EXISTS flux (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: campaigns
CREATE TABLE IF NOT EXISTS campaigns (
    id BIGSERIAL PRIMARY KEY,
    year INTEGER UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'VALIDATED', 'REJECTED', 'OFFICIAL')),
    description TEXT,
    created_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: activity_data
CREATE TABLE IF NOT EXISTS activity_data (
    id BIGSERIAL PRIMARY KEY,
    campaign_id BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    flux_id BIGINT NOT NULL REFERENCES flux(id) ON DELETE CASCADE,
    value_l0 DECIMAL(20, 4) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('DRAFT', 'SUBMITTED', 'VALIDATED', 'REJECTED')),
    comment TEXT,
    created_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    validated_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    validated_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(campaign_id, flux_id)
);

-- Table: ventilation_lines
CREATE TABLE IF NOT EXISTS ventilation_lines (
    id BIGSERIAL PRIMARY KEY,
    activity_data_id BIGINT NOT NULL REFERENCES activity_data(id) ON DELETE CASCADE,
    dimension VARCHAR(50) NOT NULL CHECK (dimension IN ('TERRITORY', 'SECTOR', 'TECHNOLOGY')),
    value DECIMAL(20, 4) NOT NULL,
    percentage DECIMAL(5, 2),
    territory_id BIGINT REFERENCES territories(id) ON DELETE CASCADE,
    sector_id BIGINT REFERENCES sectors(id) ON DELETE CASCADE,
    technology_id BIGINT REFERENCES technologies(id) ON DELETE CASCADE,
    comment TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_ventilation_territory UNIQUE (activity_data_id, dimension, territory_id),
    CONSTRAINT uk_ventilation_sector UNIQUE (activity_data_id, dimension, sector_id),
    CONSTRAINT uk_ventilation_technology UNIQUE (activity_data_id, dimension, technology_id),
    CONSTRAINT chk_reference_integrity CHECK (
        (dimension = 'TERRITORY' AND territory_id IS NOT NULL AND sector_id IS NULL AND technology_id IS NULL) OR
        (dimension = 'SECTOR' AND sector_id IS NOT NULL AND territory_id IS NULL AND technology_id IS NULL) OR
        (dimension = 'TECHNOLOGY' AND technology_id IS NOT NULL AND territory_id IS NULL AND sector_id IS NULL)
    )
);

-- Table: attachments
CREATE TABLE IF NOT EXISTS attachments (
    id BIGSERIAL PRIMARY KEY,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT NOT NULL,
    uploaded_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT NOT NULL,
    action VARCHAR(50) NOT NULL,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    old_value TEXT,
    new_value TEXT,
    ip_address VARCHAR(45),
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 2. INDEX POUR PERFORMANCE
-- =====================================================

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_territories_type ON territories(type);
CREATE INDEX idx_territories_parent ON territories(parent_id);
CREATE INDEX idx_technologies_sector ON technologies(sector_id);
CREATE INDEX idx_campaigns_year ON campaigns(year);
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_activity_data_campaign ON activity_data(campaign_id);
CREATE INDEX idx_activity_data_flux ON activity_data(flux_id);
CREATE INDEX idx_activity_data_status ON activity_data(status);
CREATE INDEX idx_ventilation_lines_activity_data ON ventilation_lines(activity_data_id);
CREATE INDEX idx_ventilation_lines_dimension ON ventilation_lines(dimension);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- =====================================================
-- 3. COMMENTAIRES SUR LES TABLES
-- =====================================================

COMMENT ON TABLE organizations IS 'Organisations impliquées dans le processus de collecte';
COMMENT ON TABLE users IS 'Utilisateurs du système (SUPERADMIN, PFN, PFS, ACTOR_A, ACTOR_B, ACTOR_C)';
COMMENT ON TABLE territories IS 'Hiérarchie territoriale (Pays, Régions, Communes)';
COMMENT ON TABLE sectors IS 'Secteurs d''activité (Énergie, Industrie, Déchets)';
COMMENT ON TABLE technologies IS 'Technologies par secteur';
COMMENT ON TABLE flux IS 'Flux mesurés (Électricité, Gaz, etc.)';
COMMENT ON TABLE campaigns IS 'Campagnes annuelles de collecte de données';
COMMENT ON TABLE activity_data IS 'Données d''activité (valeur L0 nationale)';
COMMENT ON TABLE ventilation_lines IS 'Lignes de ventilation L1/L2/L3';
COMMENT ON TABLE attachments IS 'Pièces jointes liées aux entités';
COMMENT ON TABLE audit_logs IS 'Journal d''audit des modifications';

-- =====================================================
-- 4. TRIGGER POUR MAJ auto de updated_at
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_territories_updated_at BEFORE UPDATE ON territories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sectors_updated_at BEFORE UPDATE ON sectors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_technologies_updated_at BEFORE UPDATE ON technologies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_flux_updated_at BEFORE UPDATE ON flux
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaigns_updated_at BEFORE UPDATE ON campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_activity_data_updated_at BEFORE UPDATE ON activity_data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ventilation_lines_updated_at BEFORE UPDATE ON ventilation_lines
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_attachments_updated_at BEFORE UPDATE ON attachments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
