-- Suppression logique des utilisateurs (soft delete)
-- deleted_at NULL = utilisateur actif/non supprimé, une date = supprimé

ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP NULL;
