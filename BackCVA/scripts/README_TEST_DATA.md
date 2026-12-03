# Données de Test CVA Platform

## Vue d'ensemble

La base de données a été peuplée avec des données réalistes pour tester toutes les fonctionnalités de la plateforme CVA.

## Contenu de la base de données

### 📊 Données statistiques

- **Campaigns**: 4 campagnes (2022-2025)
- **Flux**: 18 types de flux (16 nouveaux + 2 existants)
- **Territories**: 349 territoires (1 pays + 24 régions + 324 communes)
- **ActivityData**: 6 données d'activité avec ventilations complètes
- **VentilationLines**: 64 lignes de ventilation (L1/L2/L3)
- **Users**: 6 utilisateurs avec différents rôles
- **Organizations**: 5 organisations tunisiennes
- **Technologies**: 21 technologies
- **IPCC Sectors**: 5 secteurs IPCC officiels
- **Activity Sectors**: 6 secteurs d'activité économique

## 📁 Structure des données

### 1. Secteurs IPCC (Réglementaires - Lecture seule)

| Code | Nom FR | Description |
|------|---------|-------------|
| 1 | Énergie | Combustion de carburants et émissions fugitives |
| 2 | PIUP | Procédés industriels et utilisation des produits |
| 3 | Agriculture | Émissions agricoles (élevage, cultures, sols) |
| 4 | UTCATF | Utilisation des terres et foresterie |
| 5 | Déchets | Traitement et élimination des déchets |

### 2. Secteurs d'Activité (Économiques - CRUD)

- INDUSTRY - Industrie
- TRANSPORT - Transport
- BUILDINGS - Bâtiment
- AGRICULTURE - Agriculture
- WASTE - Déchets
- SERVICES - Services

### 3. Campagnes

| Année | Nom | Statut | Description |
|-------|-----|--------|-------------|
| 2025 | Campagne 2025 | DRAFT | Préparation |
| 2024 | Campagne 2024 | DRAFT | En cours de saisie |
| 2023 | Campagne 2023 | SUBMITTED | En cours de validation |
| 2022 | Campagne 2022 | VALIDATED | Validé |

### 4. Flux créés

#### Secteur Énergie (IPCC 1)
- **FLUX-ELEC**: Production Électricité (GWh) - ✅ L1, L2, L3
- **FLUX-GAZ**: Consommation Gaz Naturel (TJ) - ✅ L1, L2
- **FLUX-FUEL**: Consommation Fuel (tonnes) - ✅ L1, L2
- **FLUX-GPL**: Consommation GPL (tonnes) - ✅ L1, L2
- **FLUX-ESS**: Consommation Essence (tonnes) - ✅ L1, L2, L3
- **FLUX-GAS**: Consommation Gasoil (tonnes) - ✅ L1, L2, L3

#### Secteur IPPU (IPCC 2)
- **FLUX-CIM**: Production Ciment (tonnes) - ✅ L1
- **FLUX-CHX**: Production Chaux (tonnes)
- **FLUX-ACR**: Production Acier (tonnes) - ✅ L1

#### Secteur Agriculture (IPCC 3)
- **FLUX-ENT**: Fermentation Entérique (têtes) - ✅ L1
- **FLUX-FUM**: Gestion Fumier (tonnes) - ✅ L1
- **FLUX-RIZ**: Culture Riz (hectares) - ✅ L1
- **FLUX-ENG**: Engrais Azotés (tonnes N) - ✅ L1

#### Secteur Déchets (IPCC 5)
- **FLUX-DSM**: Déchets Solides Municipaux (tonnes) - ✅ L1, L3
- **FLUX-EAU**: Eaux Usées Domestiques (m³) - ✅ L1
- **FLUX-BOU**: Boues de STEP (tonnes MS) - ✅ L1

### 5. Données d'Activité (Campagne 2024)

#### 📌 Donnée 1: Production Électricité
- **Flux**: FLUX-ELEC
- **Valeur L0**: 21 500 GWh
- **Statut**: DRAFT
- **Ventilations**:
  - **L1 (Territorial)**: 10 régions (Tunis 20%, Sfax 14%, etc.)
  - **L2 (Sectoriel)**: Industrie 40%, Bâtiment 30%, Services 15%, Transport 10%, Agriculture 5%
  - **L3 (Technologique)**: Cycle Combiné 50%, Turbine Gaz 30%, PV 10%, Éolien 6%, Hydro 4%

#### 📌 Donnée 2: Consommation Gaz Naturel
- **Flux**: FLUX-GAZ
- **Valeur L0**: 185 000 TJ
- **Statut**: DRAFT
- **Ventilations**:
  - **L1 (Territorial)**: 9 régions (Tunis 30%, Sfax 15%, etc.)
  - **L2 (Sectoriel)**: Industrie 50%, Bâtiment 25%, Services 15%, Agriculture 10%

#### 📌 Donnée 3: Déchets Solides Municipaux
- **Flux**: FLUX-DSM
- **Valeur L0**: 2 800 000 tonnes
- **Statut**: SUBMITTED
- **Ventilations**:
  - **L1 (Territorial)**: 10 régions (Tunis 20%, Sfax 14%, etc.)
  - **L3 (Technologique)**: Décharge 80%, Compostage 10%, Méthanisation 6%, Incinération 4%

#### 📌 Donnée 4: Consommation Essence (avec erreur QA volontaire)
- **Flux**: FLUX-ESS
- **Valeur L0**: 850 000 tonnes
- **Statut**: DRAFT
- **⚠️ Erreur Qualité**: Somme L1 = 800 000 ≠ 850 000 (pour test rapport qualité)
- **Ventilations**:
  - **L1 (Territorial)**: 9 régions (somme = 800 000 ❌)
  - **L2 (Sectoriel)**: Transport 90%, Agriculture 5%, Services 5%
  - **L3 (Technologique)**: VP 80%, Bus 10%, PL 10%

### 6. Utilisateurs de test

| Email | Mot de passe | Prénom | Nom | Rôle | Organisation |
|-------|--------------|--------|-----|------|--------------|
| admin@cva.tn | admin123 | Admin | CVA | SUPERADMIN | - |
| pfn@cva.tn | test123 | Point Focal | National | PFN | MIN-ENV |
| pfs.energie@cva.tn | test123 | Point Focal | Énergie | PFS | ANME |
| pfs.dechets@cva.tn | test123 | Point Focal | Déchets | PFS | ANGED |
| acteur.steg@cva.tn | test123 | Acteur | STEG | ACTOR_A | STEG |

### 7. Organisations

- **ANME**: Agence Nationale pour la Maîtrise de l'Énergie
- **STEG**: Société Tunisienne de l'Électricité et du Gaz
- **ANGED**: Agence Nationale de Gestion des Déchets
- **MIN-ENV**: Ministère de l'Environnement
- **INS**: Institut National de la Statistique

### 8. Technologies (21 au total)

**Énergie/Industrie**:
- TEC-CC: Cycle Combiné Gaz
- TEC-TG: Turbine à Gaz
- TEC-TV: Turbine à Vapeur
- TEC-PV: Solaire Photovoltaïque
- TEC-EOL: Éolien
- TEC-HYD: Hydraulique
- TEC-COG: Cogénération

**Transport**:
- TEC-VP: Véhicules Particuliers
- TEC-PL: Poids Lourds
- TEC-BUS: Bus et Autocars
- TEC-RAIL: Ferroviaire
- TEC-MAR: Maritime
- TEC-AER: Aérien

**Bâtiment**:
- TEC-RES: Résidentiel
- TEC-TER: Tertiaire
- TEC-CLI: Climatisation

**Déchets**:
- TEC-DEP: Décharge
- TEC-INC: Incinération
- TEC-MET: Méthanisation
- TEC-COM: Compostage

## 🧪 Scénarios de test

### Test 1: Connexion et Dashboard
1. Se connecter avec `admin@cva.tn` / `admin123`
2. Voir le dashboard avec 4 campagnes et 6 activités
3. Vérifier l'affichage des statistiques

### Test 2: Navigation dans les Flux
1. Aller dans Flux
2. Voir 18 flux avec secteurs IPCC et ventilations requises
3. Filtrer par secteur IPCC (Énergie, PIUP, Agriculture, Déchets)
4. Vérifier les badges de ventilation (L1, L2, L3, L4)

### Test 3: Création/Modification de Flux
1. Créer un nouveau Flux
2. **OBLIGATOIRE**: Sélectionner un secteur IPCC (dropdown requis)
3. Cocher les ventilations requises (L1, L2, L3, L4)
4. Valider et voir le message de succès

### Test 4: Données d'Activité avec Ventilations
1. Aller dans Données d'Activité
2. Ouvrir "Production Électricité" (21 500 GWh)
3. Voir les 3 ventilations: Territoriale (10 régions), Sectorielle (5 secteurs), Technologique (5 technologies)
4. Vérifier que les sommes matchent le L0

### Test 5: Rapport Qualité (QA/QC)
1. Ouvrir "Consommation Essence" (850 000 tonnes)
2. Cliquer sur "Générer rapport qualité"
3. **ERREUR ATTENDUE**: Ventilation L1 invalide (somme = 800 000 ≠ 850 000)
4. Voir le rapport avec statut ERROR et détails de l'erreur
5. Tolérance par défaut: 1%

### Test 6: Gestion des Territoires
1. Voir 1 pays (Tunisie)
2. Voir 24 régions (gouvernorats)
3. Voir 324 communes (délégations)
4. Vérifier la hiérarchie: COUNTRY → REGION → COMMUNE

### Test 7: Gestion des Campagnes
1. Voir 4 campagnes (2022-2025)
2. Statutsdifférents: DRAFT, SUBMITTED, VALIDATED
3. Workflows de validation PFS → PFN

### Test 8: Rôles et Permissions
1. Se connecter avec différents rôles:
   - **SUPERADMIN**: Accès total, création d'utilisateurs
   - **PFN**: Validation, consultation
   - **PFS**: Saisie secteur, validation niveau 1
   - **ACTOR_A**: Saisie données (fournisseur de données)
   - **ACTOR_B**: Répartition des données
   - **ACTOR_C**: Contrôle qualité

## 🚀 Démarrage rapide

### Backend (Spring Boot)
```bash
cd BackCVA
mvn spring-boot:run
# L'API sera disponible sur http://localhost:8082
```

### Frontend (Angular)
```bash
cd FrontCVA
npm install  # Si nécessaire
npm start
# L'application sera disponible sur http://localhost:4200
```

### Connexion
- URL: http://localhost:4200
- Email: admin@cva.tn
- Mot de passe: admin123

## 📝 Endpoints API à tester

### GET /api/campaigns
Liste toutes les campagnes (devrait retourner 4)

### GET /api/flux
Liste tous les flux avec secteurs IPCC (devrait retourner 18)

### GET /api/activity-data?campaignId=X
Liste les données d'activité de la campagne 2024

### GET /api/activity-data/{id}/quality-report
Génère le rapport qualité pour une donnée d'activité
- **Test avec ID=1**: Production Électricité → ✅ OK
- **Test avec ID=4**: Consommation Essence → ❌ ERROR (erreur volontaire)

### GET /api/territories
Liste tous les territoires (349)

### GET /api/ipcc-sectors
Liste les 5 secteurs IPCC

### GET /api/activity-sectors
Liste les 6 secteurs d'activité

### GET /api/technologies
Liste les 21 technologies

## 🐛 Tests de Validation

### ✅ Tests qui doivent PASSER
- Création de flux avec secteur IPCC obligatoire
- Données avec ventilations cohérentes (Production Électricité, Gaz, Déchets)
- Rapport qualité OK pour données valides

### ❌ Tests qui doivent ÉCHOUER
- Création de flux SANS secteur IPCC → Erreur validation
- Rapport qualité "Consommation Essence" → Erreur somme L1
- Modification de secteur IPCC (lecture seule)

## 📚 Documentation supplémentaire

- [DOMAIN_MODEL.md](../../DOMAIN_MODEL.md) - Modèle conceptuel
- [API_SPECIFICATION.md](../../API_SPECIFICATION.md) - API REST docs
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md) - Schéma BDD
- [TEST_GUIDE.md](../../TEST_GUIDE.md) - Guide de tests

## 🔄 Réinitialisation

Pour réinitialiser la base de données:
```bash
cd BackCVA/database
psql -U postgres -d cva_platform < schema.sql
psql -U postgres -d cva_platform < V3__enhance_flux_and_sectors.sql
psql -U postgres -d cva_platform < V4__test_data_complete.sql
```

## 📊 Utilisations de vérification

```sql
-- Vérifier les campagnes
SELECT year, name, status FROM campaigns ORDER BY year DESC;

-- Vérifier les flux avec secteurs IPCC
SELECT f.code, f.name, i.name_fr as secteur_ipcc, 
       f.requires_l1, f.requires_l2, f.requires_l3, f.requires_l4
FROM flux f
JOIN ipcc_sectors i ON f.ipcc_sector_id = i.id
ORDER BY i.code, f.code;

-- Vérifier les données d'activité avec ventilations
SELECT c.year, f.code, ad.value_l0, ad.unit, ad.status, 
       COUNT(vl.id) as nb_ventilations
FROM activity_data ad
JOIN campaigns c ON ad.campaign_id = c.id
JOIN flux f ON ad.flux_id = f.id
LEFT JOIN ventilation_lines vl ON ad.id = vl.activity_data_id
GROUP BY c.year, f.code, ad.value_l0, ad.unit, ad.status
ORDER BY c.year DESC, f.code;

-- Vérifier les utilisateurs
SELECT email, first_name, last_name, role, o.name as organisation
FROM users u
LEFT JOIN organizations o ON u.organization_id = o.id;
```

---

**Date de création**: 2026-02-17  
**Dernière MAJ**: 2026-02-17  
**Version**: 1.0  
**Auteur**: CVA Platform Development Team
