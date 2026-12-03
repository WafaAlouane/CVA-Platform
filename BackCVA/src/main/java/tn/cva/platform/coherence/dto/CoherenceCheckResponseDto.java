package tn.cva.platform.coherence.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.List;

/**
 * Miroir exact du JSON retourne par POST /coherence/check sur ai-service.
 * Les noms de champs (snake_case) sont conserves tels quels pour rester
 * fidele au contrat expose par le service Python.
 */
@Data
public class CoherenceCheckResponseDto {

    @JsonProperty("activity_data_id")
    private Long activityDataId;

    @JsonProperty("temporal_anomaly")
    private TemporalAnomaly temporalAnomaly;

    @JsonProperty("distribution_anomaly")
    private DistributionAnomaly distributionAnomaly;

    private String message;

    @Data
    public static class TemporalAnomaly {

        @JsonProperty("is_anomaly")
        private boolean isAnomaly;

        private Double score;

        @JsonProperty("expected_value")
        private Double expectedValue;

        @JsonProperty("expected_range")
        private List<Double> expectedRange;

        private String confidence;
    }

    @Data
    public static class DistributionAnomaly {

        @JsonProperty("is_anomaly")
        private boolean isAnomaly;

        private List<DistributionDetail> details;
    }

    @Data
    public static class DistributionDetail {

        @JsonProperty("activity_sector_code")
        private String activitySectorCode;

        @JsonProperty("declared_pct")
        private Double declaredPct;

        @JsonProperty("expected_pct")
        private Double expectedPct;

        private Double deviation;
    }
}
