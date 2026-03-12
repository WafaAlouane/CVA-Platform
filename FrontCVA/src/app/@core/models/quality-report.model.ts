/**
 * Quality Report model - validation results for ActivityData
 */
export interface QualityReport {
  activityDataId: number;
  fluxName: string;
  status: string;
  overallStatus: QualityStatus;
  tolerance: number;
  valueL0: number;
  l1Validation: DimensionValidation;
  l2Validation: DimensionValidation;
  l3Validation: DimensionValidation;
  l4Validation: DimensionValidation;
  issues: ValidationIssue[];
  summary: string;
}

export type QualityStatus = 'OK' | 'WARNING' | 'ERROR';

export interface DimensionValidation {
  dimension: string;
  required: boolean;
  hasData: boolean;
  lineCount: number;
  sumValue: number;
  difference: number;
  percentageDiff: number;
  sumValid: boolean;
  hasDuplicates: boolean;
  status: QualityStatus;
}

export interface ValidationIssue {
  code: string;
  severity: 'ERROR' | 'WARNING' | 'INFO';
  dimension?: string;
  message: string;
  messageFr: string;
}
