/**
 * Generic Sector interface for backward compatibility.
 * 
 * For new code, prefer using:
 * - ActivitySector: for L2 ventilation (economic sectors)
 * - IpccSector: for regulatory inventory (UNFCCC categories)
 * 
 * @deprecated Use ActivitySector or IpccSector instead
 */
export interface Sector {
  id: number;
  code: string;
  name: string;
  description?: string;
}

// Re-export specific sector types for convenience
export { ActivitySector } from './activity-sector.model';
export { IpccSector } from './ipcc-sector.model';
