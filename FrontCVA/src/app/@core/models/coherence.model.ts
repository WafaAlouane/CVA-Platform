/**
 * Coherence model - mirrors exactly the JSON returned by
 * GET /api/activity-data/{id}/coherence (BackCVA CoherenceController),
 * itself a mirror of ai-service's POST /coherence/check response.
 * Field names are kept in snake_case to stay faithful to that contract.
 */
export interface CoherenceTemporalAnomaly {
  is_anomaly: boolean;
  score: number | null;
  expected_value: number | null;
  expected_range: [number, number] | null;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CoherenceDistributionDetail {
  activity_sector_code: string;
  declared_pct: number;
  expected_pct: number;
  deviation: number;
}

export interface CoherenceDistributionAnomaly {
  is_anomaly: boolean;
  details: CoherenceDistributionDetail[];
}

export interface CoherenceResult {
  activity_data_id: number;
  temporal_anomaly?: CoherenceTemporalAnomaly;
  distribution_anomaly?: CoherenceDistributionAnomaly;
  message?: string;
  /** true when ai-service was unreachable; only activity_data_id/message are set in that case */
  unavailable?: boolean;
}
