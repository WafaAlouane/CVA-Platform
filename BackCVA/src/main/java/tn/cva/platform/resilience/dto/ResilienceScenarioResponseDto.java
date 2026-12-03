package tn.cva.platform.resilience.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.Map;

/**
 * Mirrors ai-service's ScenarioResponse (POST /resilience/{iso3}/scenario).
 */
@Data
public class ResilienceScenarioResponseDto {

    private String iso3;

    private boolean unavailable;

    private String message;

    private String confidence;

    @JsonProperty("years_available")
    private Integer yearsAvailable;

    private Map<String, ResilienceForecastResponseDto.SectorForecast> forecast;

    @JsonProperty("baseline_forecast")
    private Map<String, ResilienceForecastResponseDto.SectorForecast> baselineForecast;

    @JsonProperty("overrides_applied")
    private Map<String, OverrideApplied> overridesApplied;

    @Data
    public static class OverrideApplied {

        @JsonProperty("from_value")
        private Double fromValue;

        @JsonProperty("to_value")
        private Double toValue;
    }
}
