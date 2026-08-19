/**
 * Modeles pour le module SIG (carte choroplethe des territoires).
 * Reflete SigTerritoryDto / SigFluxAggregateDto cote backend.
 */

export interface SigFluxAggregate {
  fluxId: number;
  fluxCode: string;
  fluxName: string;
  unit: string;
  totalValue: number;
  declarationCount: number;
}

export interface SigTerritory {
  territoryId: number;
  code: string;
  name: string;
  aggregates: SigFluxAggregate[];
  declarationCount: number;
}
