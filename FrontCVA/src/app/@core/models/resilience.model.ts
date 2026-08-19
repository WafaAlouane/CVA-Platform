/**
 * Resilience forecast model - mirrors exactly the JSON returned by
 * GET /api/country/{isoCode}/resilience-forecast (BackCVA ResilienceController),
 * itself a mirror of ai-service's GET /resilience/{iso3}/forecast response.
 */
export type ResilienceConfidence = 'HIGH' | 'MEDIUM' | 'LOW';

export type ResilienceSector =
  | 'global'
  | 'water'
  | 'food'
  | 'health'
  | 'ecosystems'
  | 'habitat'
  | 'infrastructure';

export interface ResilienceSectorForecast {
  t1: number;
  t2: number;
  t3: number;
}

export interface ResilienceForecastResult {
  iso3: string;
  years_available: number;
  confidence?: ResilienceConfidence;
  forecast?: Record<ResilienceSector, ResilienceSectorForecast>;
  message?: string;
  /** true when the country has less than 8 complete years, or ai-service was unreachable */
  unavailable?: boolean;
}

/**
 * Mirrors GET /api/country/{isoCode}/resilience-regional-comparison, itself a
 * mirror of ai-service's GET /resilience/{iso3}/regional-comparison.
 */
export interface ResilienceGroupAverages {
  name: string;
  countries_included_count: number;
  countries_excluded: string[];
  averages?: Record<ResilienceSector, number>;
}

export interface ResilienceRegionalComparisonResult {
  iso3: string;
  year: number;
  unavailable?: boolean;
  message?: string;
  country?: Record<ResilienceSector, number>;
  region?: ResilienceGroupAverages;
  world?: ResilienceGroupAverages;
}

/**
 * Mirrors GET/POST /api/resilience/national-indicators (BackCVA
 * ResilienceNationalIndicatorsController). One row per year of manually
 * submitted national resilience indicators (Tunisia mono-country).
 */
export interface ResilienceNationalIndicatorsDto {
  id?: number;
  year: number;
  waterScore: number;
  foodScore: number;
  healthScore: number;
  ecosystemsScore: number;
  habitatScore: number;
  infrastructureScore: number;
  gainScore: number;
  readinessScore: number;
  submittedById?: number;
  submittedByName?: string;
  submittedAt?: string;
}

/**
 * The 8 fields the scenario simulator lets a user override. Any field left
 * undefined keeps its true historical value on the ai-service side.
 */
export interface ResilienceScenarioRequest {
  waterScore?: number;
  foodScore?: number;
  healthScore?: number;
  ecosystemsScore?: number;
  habitatScore?: number;
  infrastructureScore?: number;
  gainScore?: number;
  readinessScore?: number;
}

export interface ResilienceScenarioOverrideApplied {
  from_value: number;
  to_value: number;
}

/**
 * Mirrors POST /api/country/{isoCode}/resilience-scenario, itself a mirror of
 * ai-service's POST /resilience/{iso3}/scenario.
 */
export interface ResilienceScenarioResult {
  iso3: string;
  unavailable?: boolean;
  message?: string;
  confidence?: ResilienceConfidence;
  years_available?: number;
  forecast?: Record<ResilienceSector, ResilienceSectorForecast>;
  baseline_forecast?: Record<ResilienceSector, ResilienceSectorForecast>;
  overrides_applied?: Record<string, ResilienceScenarioOverrideApplied>;
}

/**
 * Mirrors GET /api/country/{isoCode}/resilience-latest-real-values, itself a
 * mirror of ai-service's GET /resilience/{iso3}/latest-real-values. `values`
 * keys are the real snake_case ND-GAIN column names (water_score, ...).
 */
export interface ResilienceLatestRealValuesResult {
  iso3: string;
  unavailable?: boolean;
  message?: string;
  year?: number;
  values?: Record<string, number>;
}
