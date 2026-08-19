package tn.cva.platform.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ResilienceNationalIndicatorsDto {

    private Long id;

    @NotNull(message = "Year is required")
    private Integer year;

    @NotNull(message = "Water score is required")
    @DecimalMin(value = "0.0", message = "Water score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Water score must be between 0 and 1")
    private BigDecimal waterScore;

    @NotNull(message = "Food score is required")
    @DecimalMin(value = "0.0", message = "Food score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Food score must be between 0 and 1")
    private BigDecimal foodScore;

    @NotNull(message = "Health score is required")
    @DecimalMin(value = "0.0", message = "Health score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Health score must be between 0 and 1")
    private BigDecimal healthScore;

    @NotNull(message = "Ecosystems score is required")
    @DecimalMin(value = "0.0", message = "Ecosystems score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Ecosystems score must be between 0 and 1")
    private BigDecimal ecosystemsScore;

    @NotNull(message = "Habitat score is required")
    @DecimalMin(value = "0.0", message = "Habitat score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Habitat score must be between 0 and 1")
    private BigDecimal habitatScore;

    @NotNull(message = "Infrastructure score is required")
    @DecimalMin(value = "0.0", message = "Infrastructure score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Infrastructure score must be between 0 and 1")
    private BigDecimal infrastructureScore;

    @NotNull(message = "Gain score is required")
    @DecimalMin(value = "0.0", message = "Gain score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Gain score must be between 0 and 1")
    private BigDecimal gainScore;

    @NotNull(message = "Readiness score is required")
    @DecimalMin(value = "0.0", message = "Readiness score must be between 0 and 1")
    @DecimalMax(value = "1.0", message = "Readiness score must be between 0 and 1")
    private BigDecimal readinessScore;

    private Long submittedById;
    private String submittedByName;
    private LocalDateTime submittedAt;
}
