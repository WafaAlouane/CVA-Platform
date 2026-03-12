export enum TerritoryType {
  COUNTRY = 'COUNTRY',
  REGION = 'REGION',
  COMMUNE = 'COMMUNE'
}

export interface Territory {
  id: number;
  code: string;
  name: string;
  type: TerritoryType;
  parentId?: number;
  parentName?: string;
  parentCode?: string;
  description?: string;
  
  // Geographic data from CSV
  superficie?: number;
  population?: number;
  nbCommunes?: number;
  
  // Country info
  countryId?: number;
  countryCode?: string;
  countryName?: string;
}
