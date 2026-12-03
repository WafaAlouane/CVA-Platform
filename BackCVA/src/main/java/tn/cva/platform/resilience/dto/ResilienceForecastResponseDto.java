package tn.cva.platform.resilience.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.Map;

/**
 * Miroir exact du JSON retourne par GET /resilience/{iso3}/forecast sur
 * ai-service. Les noms de champs (snake_case) sont conserves tels quels pour
 * rester fidele au contrat expose par le service Python.
 */
@Data
public class ResilienceForecastResponseDto {

    private String iso3;

    private boolean unavailable;

    private String message;

    private String confidence;

    @JsonProperty("years_available")
    private Integer yearsAvailable;

    private Map<String, SectorForecast> forecast;

    @Data
    public static class SectorForecast {

        private Double t1;

        private Double t2;

        private Double t3;
    }
}
