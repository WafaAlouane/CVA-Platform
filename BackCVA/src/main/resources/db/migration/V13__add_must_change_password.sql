-- Force les nouveaux comptes à changer leur mot de passe temporaire à la première connexion.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT true;

-- Les comptes déjà existants avant ce correctif ne doivent pas être bloqués :
-- on les exclut explicitement de l'obligation de changement.
UPDATE users
SET must_change_password = false
WHERE created_at < CURRENT_TIMESTAMP;
