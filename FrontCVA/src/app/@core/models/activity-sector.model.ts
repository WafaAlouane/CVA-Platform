/**
 * Activity Sector model - represents economic/final-use sectors for L2 ventilation.
 * 
 * These are the 5 activity sectors for territorial emission breakdown:
 * Industry, Transport, Buildings, Agriculture, Waste
 * 
 * Used for L2 (second level) ventilation in activity data.
 * NOT the same as IPCC sectors - these are for economic usage classification.
 */
export interface ActivitySector {
  id: number;
  code: string;           // e.g., "INDUSTRY", "TRANSPORT", etc.
  name: string;
  description?: string;
  active?: boolean;
}
