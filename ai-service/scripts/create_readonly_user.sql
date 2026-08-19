-- Utilisateur PostgreSQL en LECTURE SEULE pour ai-service.
-- A executer manuellement (psql/pgAdmin) sur la base cva_platform existante.
-- Ce script n'est PAS une migration Flyway : ai-service ne doit jamais
-- ecrire dans le schema gere par BackCVA.
--
-- Usage local (dev) :
--   psql -h 127.0.0.1 -p 5433 -U postgres -d cva_platform -f create_readonly_user.sql
--
-- Penser a changer le mot de passe ci-dessous avant execution en prod,
-- puis a le reporter dans AI_DB_PASSWORD (.env / variable d'environnement Docker).

CREATE USER ai_service_ro WITH PASSWORD 'changeme';

GRANT CONNECT ON DATABASE cva_platform TO ai_service_ro;
GRANT USAGE ON SCHEMA public TO ai_service_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO ai_service_ro;

-- Les tables creees par de futures migrations Flyway restent lisibles automatiquement :
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO ai_service_ro;
