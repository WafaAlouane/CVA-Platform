/**
 * Pure sector-status and prioritization logic for the resilience page.
 * Inputs are expected on a 0-100 scale - the ai-service API returns scores on
 * 0-1, so callers must multiply by 100 before invoking these functions.
 */

export type SectorStatus = 'urgent' | 'watch' | 'ok';
export type PriorityLevel = 'haute' | 'moyenne' | 'faible';

export const URGENT_THRESHOLD = 40;
export const SAFE_THRESHOLD = 60;
export const DECLINE_URGENT = -2;
export const DECLINE_WATCH = -3;

export const PRIORITY_HIGH_THRESHOLD = 15;
export const PRIORITY_MEDIUM_THRESHOLD = 0;

/**
 * Derives a sector's urgency from its t+1 level and its t+1 -> t+3 trend.
 */
export function computeSectorStatus(scoreT1: number, scoreT3: number): SectorStatus {
  const trend = scoreT3 - scoreT1;

  if (scoreT1 < URGENT_THRESHOLD) {
    return 'urgent';
  }

  if (scoreT1 < SAFE_THRESHOLD) {
    return trend <= DECLINE_URGENT ? 'urgent' : 'watch';
  }

  return trend <= DECLINE_WATCH ? 'watch' : 'ok';
}

/**
 * Higher = more urgent. Combines how far below the safe threshold the
 * current score is with how sharply it is expected to decline.
 */
export function computePriorityScore(scoreT1: number, scoreT3: number): number {
  const trend = scoreT3 - scoreT1;
  return Math.max(0, SAFE_THRESHOLD - scoreT1) + Math.max(0, -trend);
}

export function computePriorityLevel(priorityScore: number): PriorityLevel {
  if (priorityScore > PRIORITY_HIGH_THRESHOLD) {
    return 'haute';
  }
  if (priorityScore > PRIORITY_MEDIUM_THRESHOLD) {
    return 'moyenne';
  }
  return 'faible';
}

/**
 * Builds a per-sector insight sentence from that sector's own real scores -
 * never a text shared/duplicated across sectors with different values.
 */
export function generateSectorInsight(
  sectorName: string,
  scoreT1: number,
  scoreT3: number,
  status: SectorStatus
): string {
  const roundedT1 = Math.round(scoreT1);
  const decline = Math.round(scoreT1 - scoreT3);
  const declineAbs = Math.abs(decline);

  if (status === 'urgent') {
    if (scoreT1 < URGENT_THRESHOLD) {
      return `${roundedT1}/100 — sous le seuil de sécurité de ${URGENT_THRESHOLD}`;
    }
    return `${roundedT1}/100, en recul de ${declineAbs} points sur 3 ans`;
  }

  if (status === 'watch') {
    return `${roundedT1}/100, tendance à la baisse (${declineAbs} points sur 3 ans)`;
  }

  return `${roundedT1}/100, trajectoire stable ou favorable`;
}
