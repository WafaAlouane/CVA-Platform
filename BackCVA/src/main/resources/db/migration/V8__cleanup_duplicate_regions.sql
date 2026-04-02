-- V8: Nettoyage des territoires dupliqués
-- Supprimer les régions "TN-REG-*" et leurs communes associées
-- Les régions officielles ("TN-11"...) seront conservées.
-- Le TerritorySeeder ré-importera les communes ("TN-COM-*") avec le bon parent.

-- 1. Supprimer toutes les communes (le seeder les recréera proprement au démarrage)
DELETE FROM territories WHERE type = 'COMMUNE' AND code LIKE 'TN-COM-%';

-- 2. Déménager d'éventuels liens ventilation avant de supprimer les TN-REG (Au cas où)
-- Par sécurité, on force NULL (on est dans un environnement dev/test)
-- UPDATE ventilation_lines SET territory_id = NULL WHERE territory_id IN (SELECT id FROM territories WHERE code LIKE 'TN-REG-%');

-- 3. Supprimer les RÈGIONS dupliquées
DELETE FROM territories WHERE type = 'REGION' AND code LIKE 'TN-REG-%';
