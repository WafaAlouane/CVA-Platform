/**
 * IPCC Sector model - represents UNFCCC regulatory inventory sectors.
 * 
 * These are the 5 official GIEC/IPCC categories used for BTR reporting:
 * 1-Energy, 2-IPPU, 3-Agriculture, 4-LULUCF, 5-Waste
 * 
 * Used for classifying Flux entries in the regulatory inventory structure.
 */
export interface IpccSector {
  id: number;
  code: string;           // e.g., "1", "2", "3", "4", "5"
  name: string;           // English name
  nameFr?: string;        // French name
  description?: string;
  active?: boolean;
}
