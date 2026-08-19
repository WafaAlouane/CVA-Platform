package tn.cva.platform.resilience.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.List;
import java.util.Map;

/**
 * Miroir exact du JSON retourne par GET /resilience/{iso3}/regional-comparison
 * sur ai-service. Les noms de champs (snake_case) sont conserves tels quels
 * pour rester fidele au contrat expose par le service Python.
 */
@Data
public class ResilienceRegionalComparisonResponseDto {

    private String iso3;

    private Integer year;

    private boolean unavailable;

    private String message;

    private Map<String, Double> country;

    private GroupAverages region;

    private GroupAverages world;

    @Data
    public static class GroupAverages {

        private String name;

        @JsonProperty("countries_included_count")
        private Integer countriesIncludedCount;

        @JsonProperty("countries_excluded")
        private List<String> countriesExcluded;

        private Map<String, Double> averages;
    }
}
