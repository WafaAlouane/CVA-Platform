-- Corrige une dérive de schéma locale : certaines bases possèdent une colonne
-- audit_logs.created_at (NOT NULL, sans défaut) qui n'a jamais été créée par
-- une migration Flyway et n'est pas mappée par l'entité AuditLog (qui utilise
-- la colonne "timestamp"). Cette colonne fantôme fait échouer tout INSERT
-- dans audit_logs sur les environnements concernés.
-- No-op sur les bases qui ne possèdent pas cette colonne.

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'audit_logs' AND column_name = 'created_at'
    ) THEN
        ALTER TABLE audit_logs ALTER COLUMN created_at DROP NOT NULL;
    END IF;
END $$;
