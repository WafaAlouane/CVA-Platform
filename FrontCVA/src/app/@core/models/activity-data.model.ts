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

export enum DataMethod {
  PRODUCTION = 'PRODUCTION',
  IMPORTATION = 'IMPORTATION',
  EXPORTATION = 'EXPORTATION',
  CONSOMMATION = 'CONSOMMATION',
  VARIATION_STOCK = 'VARIATION_STOCK'
}

export enum PosteL4 {
  ENERGIE_DIRECTE = 1,
  ELECTRICITE = 2,
  PROCEDES_INDUSTRIELS = 3,
  TRANSPORT = 4,
  DECHETS = 5,
  ACHATS = 6,
  DIVERS = 7
}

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

export interface VentilationLine {
  id?: number;
  dimension: VentilationDimension;
  value: number;
  percentage?: number;
  
  territoryId?: number;
  territoryName?: string;
  territoryCode?: string;
  
  sectorId?: number;
  sectorName?: string;
  sectorCode?: string;
  
  technologyId?: number;
  technologyName?: string;
  technologyCode?: string;
  
  comment?: string;
}

export interface ActivityData {
  id: number;
  campaignId: number;
  campaignYear?: number;
  campaignName?: string;
  
  fluxId: number;
  fluxName?: string;
  fluxUnit?: string;
  
  method?: DataMethod;
  description?: string;
  source?: string;
  
  valueL0: number;
  unit: string;
  status: DataStatus;
  comment?: string;
  
  ventilations?: VentilationLine[];
  installationBilan?: InstallationBilanLine[];
  
  igesSecteor?: string;
  organismeName?: string;
  
  createdById?: number;
  createdByName?: string;
}

// Reference data constants
export const GOUVERNORATS = [
  'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Zaghouan',
  'Bizerte', 'Béja', 'Jendouba', 'Kef', 'Siliana', 'Sousse',
  'Monastir', 'Mahdia', 'Sfax', 'Kairouan', 'Kasserine', 'Sidi Bouzid',
  'Gabès', 'Médenine', 'Tataouine', 'Gafsa', 'Tozeur', 'Kébili'
];

export const SECTEURS_ACTIVITE = [
  { code: 'services', nom: 'Services' },
  { code: 'administration', nom: 'Administration' },
  { code: 'construction', nom: 'Matériaux de construction' },
  { code: 'textile', nom: 'Textile' },
  { code: 'alimentaire', nom: 'Produits alimentaires' },
  { code: 'industrie_lourde', nom: 'Industrie lourde' },
  { code: 'industrie_legere', nom: 'Industrie légère' },
  { code: 'agriculture', nom: 'Agriculture' },
  { code: 'transport', nom: 'Transport' },
  { code: 'commerce', nom: 'Commerce' },
  { code: 'batiment', nom: 'Bâtiment et travaux publics' },
  { code: 'energie', nom: 'Énergie' },
  { code: 'eau', nom: 'Eau et assainissement' },
  { code: 'sante', nom: 'Santé' },
  { code: 'education', nom: 'Éducation' },
  { code: 'tourisme', nom: 'Tourisme et hôtellerie' }
];

export const TECHNOLOGIES = [
  { code: 'TURBINE_GAZ', nom: 'Turbine à gaz', desc: 'Centrales à cycle combiné' },
  { code: 'CENTRALE_CHARBON', nom: 'Centrale charbon', desc: 'Centrales thermiques au charbon' },
  { code: 'EOLIEN', nom: 'Éolien', desc: 'Parcs éoliens terrestres et offshore' },
  { code: 'SOLAIRE_PV', nom: 'Solaire photovoltaïque', desc: 'Centrales solaires PV' },
  { code: 'SOLAIRE_THERMIQUE', nom: 'Solaire thermique', desc: 'Centrales solaires thermiques' },
  { code: 'HYDRAULIQUE', nom: 'Hydraulique', desc: 'Centrales hydroélectriques' },
  { code: 'BIOMASSE', nom: 'Biomasse', desc: 'Centrales à biomasse' },
  { code: 'GEOTHERMIE', nom: 'Géothermie', desc: 'Centrales géothermiques' },
  { code: 'NUCLEAIRE', nom: 'Nucléaire', desc: 'Centrales nucléaires' },
  { code: 'MOTEUR_DIESEL', nom: 'Moteur diesel', desc: 'Groupes électrogènes diesel' }
];

export const FLUX_L4 = [
  'Fioul domestique', 'Fioul lourd', 'Gaz naturel', 'Charbon',
  'Électricité achetée', 'Électricité autoproduite',
  'Essence 95', 'Essence 98', 'Diesel', 'GPL', 'Kérosène',
  'Clinker', 'Ciment', 'Acier', 'Aluminium', 'Verre',
  'Déchets enfouis', 'Déchets incinérés', 'Eaux usées',
  'Fluides frigorigènes', 'Engrais', 'Pesticides'
];

export const POSTES_L4 = [
  { value: 1, label: 'Poste 1 - Énergie directe' },
  { value: 2, label: 'Poste 2 - Électricité' },
  { value: 3, label: 'Poste 3 - Procédés industriels' },
  { value: 4, label: 'Poste 4 - Transport' },
  { value: 5, label: 'Poste 5 - Déchets' },
  { value: 6, label: 'Poste 6 - Achats' },
  { value: 7, label: 'Poste 7 - Divers' }
];

export const UNITES = [
  'litres', 'm³', 'tonnes', 'MWh', 'GWh', 'kg', 'kWh', 'TJ'
];
