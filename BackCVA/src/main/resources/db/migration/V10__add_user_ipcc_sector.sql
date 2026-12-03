-- Add ipcc_sector_id to users table for PFS role visibility filtering.
-- A PFS user can only view ActivityData whose Flux belongs to their assigned IPCC sector.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS ipcc_sector_id BIGINT REFERENCES ipcc_sectors(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_users_ipcc_sector ON users(ipcc_sector_id);
