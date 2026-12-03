-- V7: Ajout des champs méthode, description, source dans activity_data
-- Correspondant à la spécification CVA (onglet L0: Méthode + Description + Source)

ALTER TABLE activity_data
    ADD COLUMN IF NOT EXISTS method      VARCHAR(50),
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS source      TEXT;

COMMENT ON COLUMN activity_data.method      IS 'Méthode de collecte: PRODUCTION, IMPORTATION, EXPORTATION, DISTRIBUTION, CONSOMMATION, TRANSFORMATION, STOCKAGE, TRANSPORT';
COMMENT ON COLUMN activity_data.description IS 'Description libre de la donnée saisie (ex: Production de gaz naturel totale 2024)';
COMMENT ON COLUMN activity_data.source      IS 'Source documentaire de référence (ex: Rapport annuel STEG 2024)';
