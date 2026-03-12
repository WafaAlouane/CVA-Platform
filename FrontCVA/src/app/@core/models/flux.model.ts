/**
 * Flux model - represents an emission/activity flow.
 * 
 * Each flux is classified by an IPCC sector according to UNFCCC guidelines.
 * Ventilation requirements determine which breakdowns (L1/L2/L3/L4) are mandatory.
 */
export interface Flux {
  id: number;
  code: string;
  name: string;
  unit: string;
  description?: string;
  
  // IPCC sector classification (mandatory for BTR compliance)
  ipccSectorId: number;
  ipccSectorCode?: string;
  ipccSectorName?: string;
  
  // Ventilation requirements
  /** Whether territorial breakdown (L1) is required */
  requiresL1: boolean;
  /** Whether economic sector breakdown (L2) is required */
  requiresL2: boolean;
  /** Whether technology breakdown (L3) is required */
  requiresL3: boolean;
  /** Whether installation/site breakdown (L4) is required */
  requiresL4: boolean;
}
