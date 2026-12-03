package tn.cva.platform.resilience.dto;

import lombok.Data;

import java.util.Map;

/**
 * Mirrors ai-service's LatestRealValuesResponse (GET
 * /resilience/{iso3}/latest-real-values). `values` keys are the 8 real
 * snake_case ND-GAIN column names (water_score, food_score, ...).
 */
@Data
public class ResilienceLatestRealValuesResponseDto {

    private String iso3;

    private boolean unavailable;

    private String message;

    private Integer year;

    private Map<String, Double> values;
}
