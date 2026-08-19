package tn.cva.platform.resilience.dto;

import lombok.Data;

/**
 * Incoming request body for POST /api/country/{isoCode}/resilience-scenario
 * - plain camelCase fields, matching the convention used by every other
 * Angular->Spring DTO in this codebase (e.g. ActivityDataDto.valueL0).
 *
 * ai-service's pydantic model expects snake_case keys instead, so
 * ResilienceClient.postScenario() converts this DTO into a snake_case map
 * before sending it - never reuse this class directly as the outgoing
 * RestTemplate body.
 */
@Data
public class ResilienceScenarioRequestDto {

    private Double waterScore;
    private Double foodScore;
    private Double healthScore;
    private Double ecosystemsScore;
    private Double habitatScore;
    private Double infrastructureScore;
    private Double gainScore;
    private Double readinessScore;
}
