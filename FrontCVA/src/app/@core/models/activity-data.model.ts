// ============================================================
// MODÈLES DE DONNÉES D'ACTIVITÉ CVA
// Conforme à la spécification CVA (HTML + diagramme)
// ============================================================

export enum DataStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  VALIDATED = 'VALIDATED',
  REJECTED = 'REJECTED'
}

export enum VentilationDimension {
  TERRITORY = 'TERRITORY',
  SECTOR = 'SECTOR',
  TECHNOLOGY = 'TECHNOLOGY'
}

/** Méthode de collecte de la donnée L0 */
export enum DataMethod {
  PRODUCTION = 'PRODUCTION',
  IMPORTATION = 'IMPORTATION',
  EXPORTATION = 'EXPORTATION',
  DISTRIBUTION = 'DISTRIBUTION',
  CONSOMMATION = 'CONSOMMATION',
  TRANSFORMATION = 'TRANSFORMATION',
  STOCKAGE = 'STOCKAGE',
  TRANSPORT = 'TRANSPORT'
}

/**
 * Postes L4 — Bilan par installation.
 * IMPORTANT: String enum pour correspondre au Java enum côté backend.
 * L4 est INDÉPENDANT de L0 (pas une ventilation proportionnelle).
 */
export enum PosteL4 {
  ENERGIE_DIRECTE      = 'ENERGIE_DIRECTE',
  ELECTRICITE          = 'ELECTRICITE',
  PROCEDES_INDUSTRIELS = 'PROCEDES_INDUSTRIELS',
  TRANSPORT            = 'TRANSPORT',
  DECHETS              = 'DECHETS',
  ACHATS               = 'ACHATS',
  DIVERS               = 'DIVERS'
}

/** Bilan par installation (L4) — Indépendant de L0 */
export interface InstallationBilanLine {
  id?: number;
  poste: PosteL4;
  posteName?: string;
  fluxId: number;
  fluxName?: string;
  unit: string;
  quantity: number;
  comment?: string;
}

/** Ligne de ventilation L1/L2/L3 */
export interface VentilationLine {
  id?: number;
  dimension: VentilationDimension;
  value: number;
  percentage?: number;

  // L1 - TERRITORY
  territoryId?: number;
  territoryName?: string;
  territoryCode?: string;

  // L2 - SECTOR (activitySector)
  activitySectorId?: number;
  activitySectorName?: string;
  activitySectorCode?: string;
  // Anciens noms (rétrocompatibilité)
  sectorId?: number;
  sectorName?: string;
  sectorCode?: string;

  // L3 - TECHNOLOGY
  technologyId?: number;
  technologyName?: string;
  technologyCode?: string;

  comment?: string;
}

/** Donnée d'activité principale */
export interface ActivityData {
  id?: number;
  campaignId: number;
  campaignYear?: number;
  campaignName?: string;

  fluxId: number;
  fluxName?: string;
  fluxUnit?: string;

  /** Valeur nationale totale L0 */
  valueL0: number;
  unit: string;

  /** Méthode de collecte (spec onglet L0) */
  method?: DataMethod;

  /** Description de la donnée */
  description?: string;

  /** Source documentaire */
  source?: string;

  status?: DataStatus;
  comment?: string;

  /** Ventilations L1/L2/L3 */
  ventilations?: VentilationLine[];

  /** Bilan par installation L4 (indépendant de L0) */
  installationBilan?: InstallationBilanLine[];

  createdById?: number;
  createdByName?: string;
}

// ============================================================
// DONNÉES DE RÉFÉRENCE STATIQUES
// ============================================================

export const GOUVERNORATS = [
  'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Zaghouan',
  'Bizerte', 'Béja', 'Jendouba', 'Kef', 'Siliana', 'Sousse',
  'Monastir', 'Mahdia', 'Sfax', 'Kairouan', 'Kasserine', 'Sidi Bouzid',
  'Gabès', 'Médenine', 'Tataouine', 'Gafsa', 'Tozeur', 'Kébili'
];

export const SECTEURS_ACTIVITE = [
  { code: 'services',         nom: 'Services' },
  { code: 'administration',   nom: 'Administration' },
  { code: 'construction',     nom: 'Matériaux de construction' },
  { code: 'textile',          nom: 'Textile' },
  { code: 'alimentaire',      nom: 'Produits alimentaires' },
  { code: 'industrie_lourde', nom: 'Industrie lourde' },
  { code: 'industrie_legere', nom: 'Industrie légère' },
  { code: 'agriculture',      nom: 'Agriculture' },
  { code: 'transport',        nom: 'Transport' },
  { code: 'commerce',         nom: 'Commerce' },
  { code: 'batiment',         nom: 'Bâtiment et travaux publics' },
  { code: 'energie',          nom: 'Énergie' },
  { code: 'eau',              nom: 'Eau et assainissement' },
  { code: 'sante',            nom: 'Santé' },
  { code: 'education',        nom: 'Éducation' },
  { code: 'tourisme',         nom: 'Tourisme et hôtellerie' }
];

export const TECHNOLOGIES = [
  { code: 'TURBINE_GAZ',       nom: 'Turbine à gaz',              desc: 'Centrales à cycle combiné' },
  { code: 'CENTRALE_CHARBON',  nom: 'Centrale charbon',            desc: 'Centrales thermiques au charbon' },
  { code: 'EOLIEN',            nom: 'Éolien',                      desc: 'Parcs éoliens terrestres et offshore' },
  { code: 'SOLAIRE_PV',        nom: 'Solaire photovoltaïque',      desc: 'Centrales solaires PV' },
  { code: 'SOLAIRE_THERMIQUE', nom: 'Solaire thermique',           desc: 'Centrales solaires thermiques' },
  { code: 'HYDRAULIQUE',       nom: 'Hydraulique',                  desc: 'Centrales hydroélectriques' },
  { code: 'BIOMASSE',          nom: 'Biomasse',                     desc: 'Centrales à biomasse' },
  { code: 'GEOTHERMIE',        nom: 'Géothermie',                   desc: 'Centrales géothermiques' },
  { code: 'NUCLEAIRE',         nom: 'Nucléaire',                    desc: 'Centrales nucléaires' },
  { code: 'MOTEUR_DIESEL',     nom: 'Moteur diesel',               desc: 'Groupes électrogènes diesel' }
];

/** Flux disponibles pour la saisie L4 */
export const FLUX_L4 = [
  'Fioul domestique', 'Fioul lourd', 'Gaz naturel', 'Charbon',
  'Électricité achetée', 'Électricité autoproduite',
  'Essence 95', 'Essence 98', 'Diesel', 'GPL', 'Kérosène',
  'Clinker', 'Ciment', 'Acier', 'Aluminium', 'Verre',
  'Déchets enfouis', 'Déchets incinérés', 'Eaux usées',
  'Fluides frigorigènes', 'Engrais', 'Pesticides'
];

/** Libellés des postes L4 */
export const POSTES_L4 = [
  { value: PosteL4.ENERGIE_DIRECTE,      label: 'Poste 1 — Énergie directe' },
  { value: PosteL4.ELECTRICITE,          label: 'Poste 2 — Électricité' },
  { value: PosteL4.PROCEDES_INDUSTRIELS, label: 'Poste 3 — Procédés industriels' },
  { value: PosteL4.TRANSPORT,            label: 'Poste 4 — Transport' },
  { value: PosteL4.DECHETS,             label: 'Poste 5 — Déchets' },
  { value: PosteL4.ACHATS,              label: 'Poste 6 — Achats' },
  { value: PosteL4.DIVERS,              label: 'Poste 7 — Divers' }
];

export const UNITES = ['litres', 'm³', 'tonnes', 'MWh', 'GWh', 'kg', 'kWh', 'TJ', 'barils', 'm3'];

export const METHODES_L0 = [
  { value: DataMethod.PRODUCTION,     label: 'Production' },
  { value: DataMethod.IMPORTATION,    label: 'Importation' },
  { value: DataMethod.EXPORTATION,    label: 'Exportation' },
  { value: DataMethod.DISTRIBUTION,   label: 'Distribution' },
  { value: DataMethod.CONSOMMATION,   label: 'Consommation' },
  { value: DataMethod.TRANSFORMATION, label: 'Transformation' },
  { value: DataMethod.STOCKAGE,       label: 'Stockage' },
  { value: DataMethod.TRANSPORT,      label: 'Transport' }
];
