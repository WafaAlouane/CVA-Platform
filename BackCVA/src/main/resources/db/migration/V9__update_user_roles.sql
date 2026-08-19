-- Migration V9: Mise à jour des rôles utilisateurs
-- De l'ancien système (ADMIN, ACTOR) aux vrais rôles CVA (SUPERADMIN, PFN, PFS, ACTOR_A, ACTOR_B, ACTOR_C)

-- 1. Supprimer l'ancienne contrainte pour libérer les UPDATEs
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- 2. Migrer les données (aucune contrainte active pendant cette étape)
UPDATE users SET role = 'SUPERADMIN' WHERE role = 'ADMIN';
UPDATE users SET role = 'ACTOR_A'    WHERE role = 'ACTOR';

-- 3. Ajouter la nouvelle contrainte une fois les données propres
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('SUPERADMIN', 'PFN', 'PFS', 'ACTOR_A', 'ACTOR_B', 'ACTOR_C'));
