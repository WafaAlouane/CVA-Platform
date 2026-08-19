-- V4: Données de test complètes pour CVA Platform
-- Ce script insère des données réalistes pour tester la plateforme
-- Compatible avec schema.sql (tables sectors) et V3 (tables ipcc_sectors/activity_sectors)

-- =====================================================
-- 1. SECTEURS (table originale schema.sql)
-- =====================================================
INSERT INTO sectors (code, name, description) VALUES
('INDUSTRY', 'Industrie', 'Secteur industriel manufacturier et extractif'),
('TRANSPORT', 'Transport', 'Transport routier, ferroviaire, maritime et aérien'),
('BUILDINGS', 'Bâtiment', 'Bâtiments résidentiels et tertiaires'),
('AGRICULTURE', 'Agriculture', 'Activités agricoles et élevage'),
('WASTE', 'Déchets', 'Gestion et traitement des déchets'),
('SERVICES', 'Services', 'Secteur tertiaire et services')
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- =====================================================
-- 2. SECTEURS IPCC (si table existe - créée par V3)
-- =====================================================
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ipcc_sectors') THEN
        INSERT INTO ipcc_sectors (code, name, name_fr, description, active) VALUES
        ('1', 'Energy', 'Énergie', 'Combustion de carburants et émissions fugitives', true),
        ('2', 'IPPU', 'PIUP', 'Procédés industriels et utilisation des produits', true),
        ('3', 'Agriculture', 'Agriculture', 'Émissions agricoles (élevage, cultures, sols)', true),
        ('4', 'LULUCF', 'UTCATF', 'Utilisation des terres et foresterie', true),
        ('5', 'Waste', 'Déchets', 'Traitement et élimination des déchets', true)
        ON CONFLICT (code) DO UPDATE SET
            name = EXCLUDED.name,
            name_fr = EXCLUDED.name_fr,
            description = EXCLUDED.description;
    END IF;
END $$;

-- =====================================================
-- 3. SECTEURS D'ACTIVITÉ (si table existe - créée par V3)
-- =====================================================
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'activity_sectors') THEN
        INSERT INTO activity_sectors (code, name, description, active) VALUES
        ('INDUSTRY', 'Industrie', 'Secteur industriel manufacturier et extractif', true),
        ('TRANSPORT', 'Transport', 'Transport routier, ferroviaire, maritime et aérien', true),
        ('BUILDINGS', 'Bâtiment', 'Bâtiments résidentiels et tertiaires', true),
        ('AGRICULTURE', 'Agriculture', 'Activités agricoles et élevage', true),
        ('WASTE', 'Déchets', 'Gestion et traitement des déchets', true),
        ('SERVICES', 'Services', 'Secteur tertiaire et services', true)
        ON CONFLICT (code) DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description;
    END IF;
END $$;

-- =====================================================
-- 3. PAYS ET TERRITOIRES (Tunisie)
-- =====================================================
INSERT INTO territories (code, name, type, description, superficie, population) 
VALUES ('TN', 'Tunisie', 'COUNTRY', 'République Tunisienne', 163610, 11800000) 
ON CONFLICT (code) DO NOTHING;

-- Régions (24 Gouvernorats)
INSERT INTO territories (code, name, type, parent_id, superficie, population, nb_communes) VALUES
('TN-11', 'Tunis', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 288, 1056000, 4),
('TN-12', 'Ariana', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 482, 576000, 7),
('TN-13', 'Ben Arous', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 761, 632000, 13),
('TN-14', 'Manouba', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 1137, 379000, 8),
('TN-21', 'Nabeul', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 2788, 787000, 16),
('TN-22', 'Zaghouan', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 2768, 176000, 6),
('TN-23', 'Bizerte', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 3685, 568000, 14),
('TN-31', 'Béja', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 3558, 303000, 9),
('TN-32', 'Jendouba', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 3102, 401000, 9),
('TN-33', 'Le Kef', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 4965, 243000, 11),
('TN-34', 'Siliana', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 4631, 223000, 11),
('TN-41', 'Kairouan', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 6712, 570000, 13),
('TN-42', 'Kasserine', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 8066, 439000, 13),
('TN-43', 'Sidi Bouzid', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 6994, 429000, 12),
('TN-51', 'Sousse', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 2669, 674000, 16),
('TN-52', 'Monastir', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 1024, 548000, 13),
('TN-53', 'Mahdia', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 2966, 410000, 11),
('TN-61', 'Sfax', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 7545, 955000, 16),
('TN-71', 'Gafsa', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 8990, 337000, 11),
('TN-72', 'Tozeur', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 4719, 107000, 5),
('TN-73', 'Kebili', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 22084, 156000, 6),
('TN-81', 'Gabès', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 7166, 374000, 10),
('TN-82', 'Médenine', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 8588, 479000, 9),
('TN-83', 'Tataouine', 'REGION', (SELECT id FROM territories WHERE code = 'TN'), 38889, 149000, 7)
ON CONFLICT (code) DO UPDATE SET
    superficie = EXCLUDED.superficie,
    population = EXCLUDED.population,
    nb_communes = EXCLUDED.nb_communes;

-- =====================================================
-- 4. TECHNOLOGIES (ventilation L3) - référence sectors
-- =====================================================
INSERT INTO technologies (code, name, sector_id, description) VALUES
-- Technologies Énergie/Industrie
('TEC-CC', 'Cycle Combiné Gaz', (SELECT id FROM sectors WHERE code = 'INDUSTRY'), 'Centrale à cycle combiné gaz naturel'),
('TEC-TG', 'Turbine à Gaz', (SELECT id FROM sectors WHERE code = 'INDUSTRY'), 'Turbine à gaz simple cycle'),
('TEC-TV', 'Turbine à Vapeur', (SELECT id FROM sectors WHERE code = 'INDUSTRY'), 'Centrale thermique vapeur'),
('TEC-PV', 'Solaire Photovoltaïque', (SELECT id FROM sectors WHERE code = 'INDUSTRY'), 'Centrale solaire PV'),
('TEC-EOL', 'Éolien', (SELECT id FROM sectors WHERE code = 'INDUSTRY'), 'Parc éolien terrestre'),
('TEC-HYD', 'Hydraulique', (SELECT id FROM sectors WHERE code = 'INDUSTRY'), 'Centrale hydraulique'),
('TEC-COG', 'Cogénération', (SELECT id FROM sectors WHERE code = 'INDUSTRY'), 'Installation de cogénération'),
-- Technologies Transport
('TEC-VP', 'Véhicules Particuliers', (SELECT id FROM sectors WHERE code = 'TRANSPORT'), 'Voitures particulières essence/diesel'),
('TEC-PL', 'Poids Lourds', (SELECT id FROM sectors WHERE code = 'TRANSPORT'), 'Camions et poids lourds'),
('TEC-BUS', 'Bus et Autocars', (SELECT id FROM sectors WHERE code = 'TRANSPORT'), 'Transport collectif routier'),
('TEC-RAIL', 'Ferroviaire', (SELECT id FROM sectors WHERE code = 'TRANSPORT'), 'Transport ferroviaire'),
('TEC-MAR', 'Maritime', (SELECT id FROM sectors WHERE code = 'TRANSPORT'), 'Transport maritime et ports'),
('TEC-AER', 'Aérien', (SELECT id FROM sectors WHERE code = 'TRANSPORT'), 'Transport aérien domestique'),
-- Technologies Bâtiment
('TEC-RES', 'Résidentiel', (SELECT id FROM sectors WHERE code = 'BUILDINGS'), 'Bâtiments résidentiels'),
('TEC-TER', 'Tertiaire', (SELECT id FROM sectors WHERE code = 'BUILDINGS'), 'Bâtiments tertiaires et commerciaux'),
('TEC-CLI', 'Climatisation', (SELECT id FROM sectors WHERE code = 'BUILDINGS'), 'Systèmes de climatisation'),
-- Technologies Déchets
('TEC-DEP', 'Décharge', (SELECT id FROM sectors WHERE code = 'WASTE'), 'Mise en décharge contrôlée'),
('TEC-INC', 'Incinération', (SELECT id FROM sectors WHERE code = 'WASTE'), 'Incinération des déchets'),
('TEC-MET', 'Méthanisation', (SELECT id FROM sectors WHERE code = 'WASTE'), 'Méthanisation et biogaz'),
('TEC-COM', 'Compostage', (SELECT id FROM sectors WHERE code = 'WASTE'), 'Compostage déchets organiques')
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description;

-- =====================================================
-- 5. FLUX (avec ipcc_sector_id obligatoire)
-- =====================================================

-- Insérer les flux avec ipcc_sector_id
INSERT INTO flux (code, name, unit, description, ipcc_sector_id, requires_l1, requires_l2, requires_l3, requires_l4) VALUES
-- Flux Énergie (secteur IPCC 1)
('FLUX-ELEC', 'Production Électricité', 'GWh', 'Production électrique nationale', 
    (SELECT id FROM ipcc_sectors WHERE code = '1'), true, true, true, false),
('FLUX-GAZ', 'Consommation Gaz Naturel', 'TJ', 'Consommation de gaz naturel', 
    (SELECT id FROM ipcc_sectors WHERE code = '1'), true, true, false, false),
('FLUX-FUEL', 'Consommation Fuel', 'tonnes', 'Consommation de fuel lourd et léger', 
    (SELECT id FROM ipcc_sectors WHERE code = '1'), true, true, false, false),
('FLUX-GPL', 'Consommation GPL', 'tonnes', 'Consommation de GPL', 
    (SELECT id FROM ipcc_sectors WHERE code = '1'), true, true, false, false),
('FLUX-ESS', 'Consommation Essence', 'tonnes', 'Consommation essence transport', 
    (SELECT id FROM ipcc_sectors WHERE code = '1'), true, true, true, false),
('FLUX-GAS', 'Consommation Gasoil', 'tonnes', 'Consommation gasoil transport et industrie', 
    (SELECT id FROM ipcc_sectors WHERE code = '1'), true, true, true, false),
-- Flux IPPU (secteur IPCC 2)
('FLUX-CIM', 'Production Ciment', 'tonnes', 'Production de ciment', 
    (SELECT id FROM ipcc_sectors WHERE code = '2'), true, false, false, false),
('FLUX-CHX', 'Production Chaux', 'tonnes', 'Production de chite vive et chaux', 
    (SELECT id FROM ipcc_sectors WHERE code = '2'), false, false, false, false),
('FLUX-ACR', 'Production Acier', 'tonnes', 'Production sidérurgique', 
    (SELECT id FROM ipcc_sectors WHERE code = '2'), true, false, false, false),
-- Flux Agriculture (secteur IPCC 3)
('FLUX-ENT', 'Fermentation Entérique', 'têtes', 'Cheptel bovin, ovin, caprin', 
    (SELECT id FROM ipcc_sectors WHERE code = '3'), true, false, false, false),
('FLUX-FUM', 'Gestion Fumier', 'tonnes', 'Gestion des dejections animales', 
    (SELECT id FROM ipcc_sectors WHERE code = '3'), true, false, false, false),
('FLUX-RIZ', 'Culture Riz', 'hectares', 'Superficie rizicole inondée', 
    (SELECT id FROM ipcc_sectors WHERE code = '3'), true, false, false, false),
('FLUX-ENG', 'Engrais Azotés', 'tonnes N', 'Utilisation engrais azotés synthétiques', 
    (SELECT id FROM ipcc_sectors WHERE code = '3'), true, false, false, false),
-- Flux Déchets (secteur IPCC 5)
('FLUX-DSM', 'Déchets Solides Municipaux', 'tonnes', 'Déchets ménagers et assimilés en décharge', 
    (SELECT id FROM ipcc_sectors WHERE code = '5'), true, false, true, false),
('FLUX-EAU', 'Eaux Usées Domestiques', 'm³', 'Volume eaux usées traitées/non traitées', 
    (SELECT id FROM ipcc_sectors WHERE code = '5'), true, false, false, false),
('FLUX-BOU', 'Boues de STEP', 'tonnes MS', 'Boues de stations d épuration', 
    (SELECT id FROM ipcc_sectors WHERE code = '5'), true, false, false, false)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    unit = EXCLUDED.unit,
    description = EXCLUDED.description,
    ipcc_sector_id = EXCLUDED.ipcc_sector_id,
    requires_l1 = EXCLUDED.requires_l1,
    requires_l2 = EXCLUDED.requires_l2,
    requires_l3 = EXCLUDED.requires_l3,
    requires_l4 = EXCLUDED.requires_l4;

-- =====================================================
-- 6. CAMPAGNES
-- =====================================================
INSERT INTO campaigns (year, name, status, description) VALUES
(2022, 'Campagne 2022', 'VALIDATED', 'Inventaire GES année 2022 - Validé'),
(2023, 'Campagne 2023', 'SUBMITTED', 'Inventaire GES année 2023 - En cours de validation'),
(2024, 'Campagne 2024', 'DRAFT', 'Inventaire GES année 2024 - En cours de saisie'),
(2025, 'Campagne 2025', 'DRAFT', 'Inventaire GES année 2025 - Préparation')
ON CONFLICT (year) DO UPDATE SET
    name = EXCLUDED.name,
    status = EXCLUDED.status,
    description = EXCLUDED.description;

-- =====================================================
-- 7. DONNÉES D'ACTIVITÉ (L0) pour campagne 2024
-- =====================================================
DO $$
DECLARE
    v_campaign_id BIGINT;
    v_flux_elec_id BIGINT;
    v_flux_gaz_id BIGINT;
    v_flux_dsm_id BIGINT;
    v_flux_ess_id BIGINT;
    v_ad_elec_id BIGINT;
    v_ad_gaz_id BIGINT;
    v_ad_dsm_id BIGINT;
    v_ad_ess_id BIGINT;
BEGIN
    -- Get IDs
    SELECT id INTO v_campaign_id FROM campaigns WHERE year = 2024;
    SELECT id INTO v_flux_elec_id FROM flux WHERE code = 'FLUX-ELEC';
    SELECT id INTO v_flux_gaz_id FROM flux WHERE code = 'FLUX-GAZ';
    SELECT id INTO v_flux_dsm_id FROM flux WHERE code = 'FLUX-DSM';
    SELECT id INTO v_flux_ess_id FROM flux WHERE code = 'FLUX-ESS';

    -- ===== Donnée 1: Production Électricité =====
    INSERT INTO activity_data (campaign_id, flux_id, value_l0, unit, status, comment)
    VALUES (v_campaign_id, v_flux_elec_id, 21500.00, 'GWh', 'DRAFT', 
            'Production électrique nationale 2024 - Source: STEG')
    ON CONFLICT (campaign_id, flux_id) DO UPDATE SET value_l0 = 21500.00
    RETURNING id INTO v_ad_elec_id;

    -- Ventilation L1 (Territoriale) pour Électricité
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, territory_id) VALUES
    (v_ad_elec_id, 'TERRITORY', 4300.00, 20.00, (SELECT id FROM territories WHERE code = 'TN-11')),
    (v_ad_elec_id, 'TERRITORY', 2580.00, 12.00, (SELECT id FROM territories WHERE code = 'TN-12')),
    (v_ad_elec_id, 'TERRITORY', 2150.00, 10.00, (SELECT id FROM territories WHERE code = 'TN-13')),
    (v_ad_elec_id, 'TERRITORY', 3010.00, 14.00, (SELECT id FROM territories WHERE code = 'TN-61')),
    (v_ad_elec_id, 'TERRITORY', 2365.00, 11.00, (SELECT id FROM territories WHERE code = 'TN-51')),
    (v_ad_elec_id, 'TERRITORY', 1720.00, 8.00, (SELECT id FROM territories WHERE code = 'TN-21')),
    (v_ad_elec_id, 'TERRITORY', 1505.00, 7.00, (SELECT id FROM territories WHERE code = 'TN-23')),
    (v_ad_elec_id, 'TERRITORY', 1290.00, 6.00, (SELECT id FROM territories WHERE code = 'TN-41')),
    (v_ad_elec_id, 'TERRITORY', 1075.00, 5.00, (SELECT id FROM territories WHERE code = 'TN-81')),
    (v_ad_elec_id, 'TERRITORY', 1505.00, 7.00, (SELECT id FROM territories WHERE code = 'TN-52'))
    ON CONFLICT DO NOTHING;

    -- Ventilation L2 (Sectorielle) pour Électricité
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, sector_id) VALUES
    (v_ad_elec_id, 'SECTOR', 8600.00, 40.00, (SELECT id FROM sectors WHERE code = 'INDUSTRY')),
    (v_ad_elec_id, 'SECTOR', 6450.00, 30.00, (SELECT id FROM sectors WHERE code = 'BUILDINGS')),
    (v_ad_elec_id, 'SECTOR', 3225.00, 15.00, (SELECT id FROM sectors WHERE code = 'SERVICES')),
    (v_ad_elec_id, 'SECTOR', 2150.00, 10.00, (SELECT id FROM sectors WHERE code = 'TRANSPORT')),
    (v_ad_elec_id, 'SECTOR', 1075.00, 5.00, (SELECT id FROM sectors WHERE code = 'AGRICULTURE'))
    ON CONFLICT DO NOTHING;

    -- Ventilation L3 (Technologique) pour Électricité
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, technology_id) VALUES
    (v_ad_elec_id, 'TECHNOLOGY', 10750.00, 50.00, (SELECT id FROM technologies WHERE code = 'TEC-CC')),
    (v_ad_elec_id, 'TECHNOLOGY', 6450.00, 30.00, (SELECT id FROM technologies WHERE code = 'TEC-TG')),
    (v_ad_elec_id, 'TECHNOLOGY', 2150.00, 10.00, (SELECT id FROM technologies WHERE code = 'TEC-PV')),
    (v_ad_elec_id, 'TECHNOLOGY', 1290.00, 6.00, (SELECT id FROM technologies WHERE code = 'TEC-EOL')),
    (v_ad_elec_id, 'TECHNOLOGY', 860.00, 4.00, (SELECT id FROM technologies WHERE code = 'TEC-HYD'))
    ON CONFLICT DO NOTHING;

    -- ===== Donnée 2: Consommation Gaz Naturel =====
    INSERT INTO activity_data (campaign_id, flux_id, value_l0, unit, status, comment)
    VALUES (v_campaign_id, v_flux_gaz_id, 185000.00, 'TJ', 'DRAFT', 
            'Consommation gaz naturel nationale 2024 - Source: STEG')
    ON CONFLICT (campaign_id, flux_id) DO UPDATE SET value_l0 = 185000.00
    RETURNING id INTO v_ad_gaz_id;

    -- Ventilation L1 pour Gaz
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, territory_id) VALUES
    (v_ad_gaz_id, 'TERRITORY', 55500.00, 30.00, (SELECT id FROM territories WHERE code = 'TN-11')),
    (v_ad_gaz_id, 'TERRITORY', 27750.00, 15.00, (SELECT id FROM territories WHERE code = 'TN-61')),
    (v_ad_gaz_id, 'TERRITORY', 22200.00, 12.00, (SELECT id FROM territories WHERE code = 'TN-51')),
    (v_ad_gaz_id, 'TERRITORY', 18500.00, 10.00, (SELECT id FROM territories WHERE code = 'TN-81')),
    (v_ad_gaz_id, 'TERRITORY', 18500.00, 10.00, (SELECT id FROM territories WHERE code = 'TN-13')),
    (v_ad_gaz_id, 'TERRITORY', 14800.00, 8.00, (SELECT id FROM territories WHERE code = 'TN-12')),
    (v_ad_gaz_id, 'TERRITORY', 9250.00, 5.00, (SELECT id FROM territories WHERE code = 'TN-21')),
    (v_ad_gaz_id, 'TERRITORY', 9250.00, 5.00, (SELECT id FROM territories WHERE code = 'TN-23')),
    (v_ad_gaz_id, 'TERRITORY', 9250.00, 5.00, (SELECT id FROM territories WHERE code = 'TN-52'))
    ON CONFLICT DO NOTHING;

    -- Ventilation L2 pour Gaz
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, sector_id) VALUES
    (v_ad_gaz_id, 'SECTOR', 92500.00, 50.00, (SELECT id FROM sectors WHERE code = 'INDUSTRY')),
    (v_ad_gaz_id, 'SECTOR', 46250.00, 25.00, (SELECT id FROM sectors WHERE code = 'BUILDINGS')),
    (v_ad_gaz_id, 'SECTOR', 27750.00, 15.00, (SELECT id FROM sectors WHERE code = 'SERVICES')),
    (v_ad_gaz_id, 'SECTOR', 18500.00, 10.00, (SELECT id FROM sectors WHERE code = 'AGRICULTURE'))
    ON CONFLICT DO NOTHING;

    -- ===== Donnée 3: Déchets Solides Municipaux =====
    INSERT INTO activity_data (campaign_id, flux_id, value_l0, unit, status, comment)
    VALUES (v_campaign_id, v_flux_dsm_id, 2800000.00, 'tonnes', 'SUBMITTED', 
            'Déchets ménagers collectés 2024 - Source: ANGED')
    ON CONFLICT (campaign_id, flux_id) DO UPDATE SET value_l0 = 2800000.00
    RETURNING id INTO v_ad_dsm_id;

    -- Ventilation L1 pour Déchets
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, territory_id) VALUES
    (v_ad_dsm_id, 'TERRITORY', 560000.00, 20.00, (SELECT id FROM territories WHERE code = 'TN-11')),
    (v_ad_dsm_id, 'TERRITORY', 392000.00, 14.00, (SELECT id FROM territories WHERE code = 'TN-61')),
    (v_ad_dsm_id, 'TERRITORY', 336000.00, 12.00, (SELECT id FROM territories WHERE code = 'TN-51')),
    (v_ad_dsm_id, 'TERRITORY', 280000.00, 10.00, (SELECT id FROM territories WHERE code = 'TN-21')),
    (v_ad_dsm_id, 'TERRITORY', 252000.00, 9.00, (SELECT id FROM territories WHERE code = 'TN-12')),
    (v_ad_dsm_id, 'TERRITORY', 224000.00, 8.00, (SELECT id FROM territories WHERE code = 'TN-13')),
    (v_ad_dsm_id, 'TERRITORY', 196000.00, 7.00, (SELECT id FROM territories WHERE code = 'TN-23')),
    (v_ad_dsm_id, 'TERRITORY', 168000.00, 6.00, (SELECT id FROM territories WHERE code = 'TN-52')),
    (v_ad_dsm_id, 'TERRITORY', 168000.00, 6.00, (SELECT id FROM territories WHERE code = 'TN-41')),
    (v_ad_dsm_id, 'TERRITORY', 224000.00, 8.00, (SELECT id FROM territories WHERE code = 'TN-81'))
    ON CONFLICT DO NOTHING;

    -- Ventilation L3 (Technologique) pour Déchets
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, technology_id) VALUES
    (v_ad_dsm_id, 'TECHNOLOGY', 2240000.00, 80.00, (SELECT id FROM technologies WHERE code = 'TEC-DEP')),
    (v_ad_dsm_id, 'TECHNOLOGY', 280000.00, 10.00, (SELECT id FROM technologies WHERE code = 'TEC-COM')),
    (v_ad_dsm_id, 'TECHNOLOGY', 168000.00, 6.00, (SELECT id FROM technologies WHERE code = 'TEC-MET')),
    (v_ad_dsm_id, 'TECHNOLOGY', 112000.00, 4.00, (SELECT id FROM technologies WHERE code = 'TEC-INC'))
    ON CONFLICT DO NOTHING;

    -- ===== Donnée 4: Consommation Essence (avec erreur volontaire pour test QA) =====
    INSERT INTO activity_data (campaign_id, flux_id, value_l0, unit, status, comment)
    VALUES (v_campaign_id, v_flux_ess_id, 850000.00, 'tonnes', 'DRAFT', 
            'Consommation essence transport 2024 - Source: Min. Énergie')
    ON CONFLICT (campaign_id, flux_id) DO UPDATE SET value_l0 = 850000.00
    RETURNING id INTO v_ad_ess_id;

    -- Ventilation L1 pour Essence (somme = 800000, pas 850000 → erreur QA)
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, territory_id) VALUES
    (v_ad_ess_id, 'TERRITORY', 200000.00, 25.00, (SELECT id FROM territories WHERE code = 'TN-11')),
    (v_ad_ess_id, 'TERRITORY', 120000.00, 15.00, (SELECT id FROM territories WHERE code = 'TN-61')),
    (v_ad_ess_id, 'TERRITORY', 100000.00, 12.50, (SELECT id FROM territories WHERE code = 'TN-51')),
    (v_ad_ess_id, 'TERRITORY', 80000.00, 10.00, (SELECT id FROM territories WHERE code = 'TN-21')),
    (v_ad_ess_id, 'TERRITORY', 80000.00, 10.00, (SELECT id FROM territories WHERE code = 'TN-12')),
    (v_ad_ess_id, 'TERRITORY', 60000.00, 7.50, (SELECT id FROM territories WHERE code = 'TN-13')),
    (v_ad_ess_id, 'TERRITORY', 60000.00, 7.50, (SELECT id FROM territories WHERE code = 'TN-23')),
    (v_ad_ess_id, 'TERRITORY', 50000.00, 6.25, (SELECT id FROM territories WHERE code = 'TN-52')),
    (v_ad_ess_id, 'TERRITORY', 50000.00, 6.25, (SELECT id FROM territories WHERE code = 'TN-81'))
    ON CONFLICT DO NOTHING;

    -- Ventilation L2 pour Essence
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, sector_id) VALUES
    (v_ad_ess_id, 'SECTOR', 765000.00, 90.00, (SELECT id FROM sectors WHERE code = 'TRANSPORT')),
    (v_ad_ess_id, 'SECTOR', 42500.00, 5.00, (SELECT id FROM sectors WHERE code = 'AGRICULTURE')),
    (v_ad_ess_id, 'SECTOR', 42500.00, 5.00, (SELECT id FROM sectors WHERE code = 'SERVICES'))
    ON CONFLICT DO NOTHING;

    -- Ventilation L3 pour Essence
    INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, technology_id) VALUES
    (v_ad_ess_id, 'TECHNOLOGY', 680000.00, 80.00, (SELECT id FROM technologies WHERE code = 'TEC-VP')),
    (v_ad_ess_id, 'TECHNOLOGY', 85000.00, 10.00, (SELECT id FROM technologies WHERE code = 'TEC-BUS')),
    (v_ad_ess_id, 'TECHNOLOGY', 85000.00, 10.00, (SELECT id FROM technologies WHERE code = 'TEC-PL'))
    ON CONFLICT DO NOTHING;

END $$;

-- =====================================================
-- 8. ORGANISATIONS
-- =====================================================
INSERT INTO organizations (code, name, acronym, type, email) VALUES
('ANME', 'Agence Nationale pour la Maîtrise de l''Énergie', 'ANME', 'Agence Publique', 'contact@anme.tn'),
('STEG', 'Société Tunisienne de l''Électricité et du Gaz', 'STEG', 'Entreprise Publique', 'contact@steg.tn'),
('ANGED', 'Agence Nationale de Gestion des Déchets', 'ANGED', 'Agence Publique', 'contact@anged.tn'),
('MIN-ENV', 'Ministère de l''Environnement', 'MENV', 'Ministère', 'contact@environnement.gov.tn'),
('INS', 'Institut National de la Statistique', 'INS', 'Institut Public', 'contact@ins.tn')
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    acronym = EXCLUDED.acronym,
    type = EXCLUDED.type;

-- =====================================================
-- 9. UTILISATEURS DE TEST
-- =====================================================
-- Mot de passe: test123 pour tous les utilisateurs de test
-- Hash BCrypt: $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/A4lyAH.HH3GbXYPPR.KmK

INSERT INTO users (email, password, first_name, last_name, role, active, organization_id, ipcc_sector_id) VALUES
('admin@cva.tn', '$2a$10$Z3Gjc/epXL8BXKegPYYd2OvLAe/vBRFu9SkEM9.HJgKzOfuKobu1y', 'Admin', 'CVA', 'SUPERADMIN', true, NULL, NULL),
('pfn@cva.tn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/A4lyAH.HH3GbXYPPR.KmK', 'Point Focal', 'National', 'PFN', true,
    (SELECT id FROM organizations WHERE code = 'MIN-ENV'), NULL),
('pfs.energie@cva.tn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/A4lyAH.HH3GbXYPPR.KmK', 'Point Focal', 'Énergie', 'PFS', true,
    (SELECT id FROM organizations WHERE code = 'ANME'), (SELECT id FROM ipcc_sectors WHERE code = '1')),
('pfs.dechets@cva.tn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/A4lyAH.HH3GbXYPPR.KmK', 'Point Focal', 'Déchets', 'PFS', true,
    (SELECT id FROM organizations WHERE code = 'ANGED'), (SELECT id FROM ipcc_sectors WHERE code = '5')),
('acteur.steg@cva.tn', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/A4lyAH.HH3GbXYPPR.KmK', 'Acteur', 'STEG', 'ACTOR_A', true,
    (SELECT id FROM organizations WHERE code = 'STEG'), NULL)
ON CONFLICT (email) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    role = EXCLUDED.role,
    ipcc_sector_id = EXCLUDED.ipcc_sector_id;

-- =====================================================
-- 10. AUDIT LOGS DE TEST (optionnel)
-- =====================================================
-- Les audit logs seront générés automatiquement lors des opérations
-- Cette section peut être activée si la structure de table le permet
-- INSERT INTO audit_logs ...

-- =====================================================
-- RÉSUMÉ DES DONNÉES DE TEST
-- =====================================================
-- Secteurs IPCC: 5
-- Secteurs d'activité: 6
-- Territoires: 1 pays + 24 régions
-- Technologies: 20
-- Flux: 16
-- Campagnes: 4 (2022-2025)
-- Données d'activité: 4 (avec ventilations complètes)
-- Organisations: 5
-- Utilisateurs: 5 (admin, PFN, 2 PFS, 1 acteur)

-- Note: La donnée "Essence" a une erreur volontaire dans la ventilation L1
-- (somme = 800000 au lieu de 850000) pour tester le rapport qualité (QA/QC)
