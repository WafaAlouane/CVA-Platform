-- Script d'insertion des données initiales
-- CVA Platform - Tunisie

-- =====================================================
-- 1. UTILISATEUR ADMIN PAR DÉFAUT
-- =====================================================
-- Mot de passe: admin123
-- Le hash BCrypt ci-dessous correspond au mot de passe "admin123"
INSERT INTO users (email, password, first_name, last_name, role, active) 
VALUES (
  'admin@cva.tn', 
  '$2a$10$Z3Gjc/epXL8BXKegPYYd2OvLAe/vBRFu9SkEM9.HJgKzOfuKobu1y', 
  'Admin', 
  'CVA', 
  'ADMIN', 
  true
) ON CONFLICT (email) DO NOTHING;

-- =====================================================
-- 2. TERRITOIRES (24 Gouvernorats de Tunisie)
-- =====================================================

-- Pays
INSERT INTO territories (code, name, type, description) 
VALUES ('TN', 'Tunisie', 'COUNTRY', 'République Tunisienne') 
ON CONFLICT (code) DO NOTHING;

-- Régions (Gouvernorats)
INSERT INTO territories (code, name, type, parent_id, description) 
VALUES 
  ('TN-11', 'Tunis', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Tunis'),
  ('TN-12', 'Ariana', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de l''Ariana'),
  ('TN-13', 'Ben Arous', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Ben Arous'),
  ('TN-14', 'Manouba', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de la Manouba'),
  ('TN-21', 'Nabeul', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Nabeul'),
  ('TN-22', 'Zaghouan', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Zaghouan'),
  ('TN-23', 'Bizerte', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Bizerte'),
  ('TN-31', 'Béja', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Béja'),
  ('TN-32', 'Jendouba', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Jendouba'),
  ('TN-33', 'Le Kef', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat du Kef'),
  ('TN-34', 'Siliana', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Siliana'),
  ('TN-41', 'Kairouan', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Kairouan'),
  ('TN-42', 'Kasserine', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Kasserine'),
  ('TN-43', 'Sidi Bouzid', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Sidi Bouzid'),
  ('TN-51', 'Sousse', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Sousse'),
  ('TN-52', 'Monastir', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Monastir'),
  ('TN-53', 'Mahdia', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Mahdia'),
  ('TN-61', 'Sfax', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Sfax'),
  ('TN-71', 'Gafsa', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Gafsa'),
  ('TN-72', 'Tozeur', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Tozeur'),
  ('TN-73', 'Kebili', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Kébili'),
  ('TN-81', 'Gabès', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Gabès'),
  ('TN-82', 'Médenine', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Médenine'),
  ('TN-83', 'Tataouine', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 'Gouvernorat de Tataouine')
ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- 3. SECTEURS
-- =====================================================

INSERT INTO sectors (code, name, description) 
VALUES 
  ('ENERGY', 'Énergie', 'Secteur de l''énergie (production, transport, distribution)'),
  ('INDUSTRY', 'Industrie', 'Secteur industriel (manufacturier, construction)'),
  ('WASTE', 'Déchets', 'Secteur de la gestion des déchets'),
  ('AGRICULTURE', 'Agriculture', 'Secteur agricole et forestier'),
  ('TRANSPORT', 'Transport', 'Secteur des transports'),
  ('BUILDING', 'Bâtiment', 'Secteur du bâtiment résidentiel et tertiaire')
ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- 4. TECHNOLOGIES (Secteur Énergie)
-- =====================================================

INSERT INTO technologies (code, name, sector_id, description) 
VALUES 
  ('TEC-CC', 'Cycle Combiné', (SELECT id FROM sectors WHERE code = 'ENERGY'), 'Centrale à cycle combiné gaz'),
  ('TEC-TG', 'Turbine à Gaz', (SELECT id FROM sectors WHERE code = 'ENERGY'), 'Turbine à gaz simple'),
  ('TEC-PV', 'Photovoltaïque', (SELECT id FROM sectors WHERE code = 'ENERGY'), 'Centrale solaire photovoltaïque'),
  ('TEC-EOL', 'Éolienne', (SELECT id FROM sectors WHERE code = 'ENERGY'), 'Parc éolien'),
  ('TEC-HYD', 'Hydraulique', (SELECT id FROM sectors WHERE code = 'ENERGY'), 'Centrale hydraulique'),
  ('TEC-COG', 'Cogénération', (SELECT id FROM sectors WHERE code = 'ENERGY'), 'Installation de cogénération'),
  ('TEC-ART', 'Acheminement/RT', (SELECT id FROM sectors WHERE code = 'ENERGY'), 'Réseau d''acheminement et transport')
ON CONFLICT (code) DO NOTHING;

-- =====================================================
-- 5. FLUX (Types de données mesurées)
-- =====================================================

DO $$
BEGIN
  -- Flux schema can be enhanced later (see V4). If ipcc_sector_id exists and is NOT NULL,
  -- seed Energy sector (code '1') to satisfy constraints.
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'flux' AND column_name = 'ipcc_sector_id'
  ) THEN
    INSERT INTO flux (code, name, unit, description, ipcc_sector_id)
    VALUES
      ('FLUX-ELEC', 'Électricité', 'GWh', 'Consommation ou production d''électricité', (SELECT id FROM ipcc_sectors WHERE code = '1')),
      ('FLUX-GAZ', 'Gaz Naturel', 'TJ', 'Consommation de gaz naturel', (SELECT id FROM ipcc_sectors WHERE code = '1')),
      ('FLUX-FUEL', 'Fuel', 'tonnes', 'Consommation de fuel', (SELECT id FROM ipcc_sectors WHERE code = '1')),
      ('FLUX-GPL', 'GPL', 'tonnes', 'Consommation de gaz de pétrole liquéfié', (SELECT id FROM ipcc_sectors WHERE code = '1')),
      ('FLUX-CHARBON', 'Charbon', 'tonnes', 'Consommation de charbon', (SELECT id FROM ipcc_sectors WHERE code = '1')),
      ('FLUX-BIOMASSE', 'Biomasse', 'tonnes', 'Consommation de biomasse', (SELECT id FROM ipcc_sectors WHERE code = '1'))
    ON CONFLICT (code) DO NOTHING;
  ELSE
    INSERT INTO flux (code, name, unit, description)
    VALUES
      ('FLUX-ELEC', 'Électricité', 'GWh', 'Consommation ou production d''électricité'),
      ('FLUX-GAZ', 'Gaz Naturel', 'TJ', 'Consommation de gaz naturel'),
      ('FLUX-FUEL', 'Fuel', 'tonnes', 'Consommation de fuel'),
      ('FLUX-GPL', 'GPL', 'tonnes', 'Consommation de gaz de pétrole liquéfié'),
      ('FLUX-CHARBON', 'Charbon', 'tonnes', 'Consommation de charbon'),
      ('FLUX-BIOMASSE', 'Biomasse', 'tonnes', 'Consommation de biomasse')
    ON CONFLICT (code) DO NOTHING;
  END IF;
END $$;

-- =====================================================
-- 6. CAMPAGNE INITIALE (Année 2024)
-- =====================================================

INSERT INTO campaigns (year, name, status, description, created_by_id) 
VALUES (
  2024, 
  'Campagne 2024', 
  'DRAFT', 
  'Campagne de collecte des données d''activité pour l''année 2024',
  (SELECT id FROM users WHERE email = 'admin@cva.tn')
) ON CONFLICT (year) DO NOTHING;

-- =====================================================
-- 7. DONNÉES D'EXEMPLE (ActivityData)
-- =====================================================

-- Production d'électricité nationale (L0) - 20 000 GWh
INSERT INTO activity_data (campaign_id, flux_id, value_l0, unit, status, comment, created_by_id) 
VALUES (
  (SELECT id FROM campaigns WHERE year = 2024),
  (SELECT id FROM flux WHERE code = 'FLUX-ELEC'),
  20000.00,
  'GWh',
  'DRAFT',
  'Production électrique nationale totale pour 2024',
  (SELECT id FROM users WHERE email = 'admin@cva.tn')
) ON CONFLICT (campaign_id, flux_id) DO NOTHING;

-- Consommation de gaz naturel nationale (L0) - 150 000 TJ
INSERT INTO activity_data (campaign_id, flux_id, value_l0, unit, status, comment, created_by_id) 
VALUES (
  (SELECT id FROM campaigns WHERE year = 2024),
  (SELECT id FROM flux WHERE code = 'FLUX-GAZ'),
  150000.00,
  'TJ',
  'DRAFT',
  'Consommation de gaz naturel nationale pour 2024',
  (SELECT id FROM users WHERE email = 'admin@cva.tn')
) ON CONFLICT (campaign_id, flux_id) DO NOTHING;

-- =====================================================
-- 8. VENTILATIONS D'EXEMPLE (L1 Territoriale)
-- =====================================================

-- Ventilation territoriale pour l'électricité (L1)
DO $$
DECLARE
    v_activity_data_id BIGINT;
BEGIN
    -- Récupérer l'ID de l'ActivityData pour l'électricité
    SELECT id INTO v_activity_data_id 
    FROM activity_data 
    WHERE campaign_id = (SELECT id FROM campaigns WHERE year = 2024)
    AND flux_id = (SELECT id FROM flux WHERE code = 'FLUX-ELEC');

    -- Ventilations par région (exemples)
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, territory_id) 
    VALUES 
      (v_activity_data_id, 'TERRITORY', 3500.00, 17.50, (SELECT id FROM territories WHERE code = 'TN-11')), -- Tunis
      (v_activity_data_id, 'TERRITORY', 2800.00, 14.00, (SELECT id FROM territories WHERE code = 'TN-61')), -- Sfax
      (v_activity_data_id, 'TERRITORY', 2200.00, 11.00, (SELECT id FROM territories WHERE code = 'TN-51')), -- Sousse
      (v_activity_data_id, 'TERRITORY', 1900.00, 9.50, (SELECT id FROM territories WHERE code = 'TN-21')), -- Nabeul
      (v_activity_data_id, 'TERRITORY', 1600.00, 8.00, (SELECT id FROM territories WHERE code = 'TN-12'))  -- Ariana
    ON CONFLICT DO NOTHING;
END $$;

-- =====================================================
-- 9. VENTILATIONS SECTORIELLES (L2)
-- =====================================================

DO $$
DECLARE
    v_activity_data_id BIGINT;
BEGIN
    -- Récupérer l'ID de l'ActivityData pour l'électricité
    SELECT id INTO v_activity_data_id 
    FROM activity_data 
    WHERE campaign_id = (SELECT id FROM campaigns WHERE year = 2024)
    AND flux_id = (SELECT id FROM flux WHERE code = 'FLUX-ELEC');

    -- Ventilations par secteur
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, sector_id) 
    VALUES 
      (v_activity_data_id, 'SECTOR', 12000.00, 60.00, (SELECT id FROM sectors WHERE code = 'ENERGY')),
      (v_activity_data_id, 'SECTOR', 5000.00, 25.00, (SELECT id FROM sectors WHERE code = 'INDUSTRY')),
      (v_activity_data_id, 'SECTOR', 3000.00, 15.00, (SELECT id FROM sectors WHERE code = 'BUILDING'))
    ON CONFLICT DO NOTHING;
END $$;

-- =====================================================
-- 10. VENTILATIONS TECHNOLOGIQUES (L3)
-- =====================================================

DO $$
DECLARE
    v_activity_data_id BIGINT;
BEGIN
    -- Récupérer l'ID de l'ActivityData pour l'électricité
    SELECT id INTO v_activity_data_id 
    FROM activity_data 
    WHERE campaign_id = (SELECT id FROM campaigns WHERE year = 2024)
    AND flux_id = (SELECT id FROM flux WHERE code = 'FLUX-ELEC');

    -- Ventilations par technologie (production)
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, technology_id) 
    VALUES 
      (v_activity_data_id, 'TECHNOLOGY', 9000.00, 45.00, (SELECT id FROM technologies WHERE code = 'TEC-CC')),  -- Cycle combiné
      (v_activity_data_id, 'TECHNOLOGY', 4500.00, 22.50, (SELECT id FROM technologies WHERE code = 'TEC-TG')),  -- Turbine à gaz
      (v_activity_data_id, 'TECHNOLOGY', 3000.00, 15.00, (SELECT id FROM technologies WHERE code = 'TEC-PV')),  -- Photovoltaïque
      (v_activity_data_id, 'TECHNOLOGY', 2000.00, 10.00, (SELECT id FROM technologies WHERE code = 'TEC-EOL')), -- Éolienne
      (v_activity_data_id, 'TECHNOLOGY', 1000.00, 5.00, (SELECT id FROM technologies WHERE code = 'TEC-HYD')),  -- Hydraulique
      (v_activity_data_id, 'TECHNOLOGY', 500.00, 2.50, (SELECT id FROM technologies WHERE code = 'TEC-COG'))    -- Cogénération
    ON CONFLICT DO NOTHING;
END $$;

-- =====================================================
-- Fin du script d'initialisation
-- =====================================================

-- Vérification des données insérées
SELECT 'Users' AS table_name, COUNT(*) AS count FROM users
UNION ALL
SELECT 'Territories', COUNT(*) FROM territories
UNION ALL
SELECT 'Sectors', COUNT(*) FROM sectors
UNION ALL
SELECT 'Technologies', COUNT(*) FROM technologies
UNION ALL
SELECT 'Flux', COUNT(*) FROM flux
UNION ALL
SELECT 'Campaigns', COUNT(*) FROM campaigns
UNION ALL
SELECT 'ActivityData', COUNT(*) FROM activity_data
UNION ALL
SELECT 'VentilationLines', COUNT(*) FROM ventilation_lines;
