package tn.cva.platform.dto.insights;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class KpiSummaryDto {
    private long totalDeclarations;
    private long validatedDeclarations;
    private double validationRate;
    private long distinctIpccSectors;
    private long currentYear;
    private long currentYearDeclarations;
    private long previousYearDeclarations;
    private Double yearOverYearChangePercent;
    /**
     * Approximate: computed as validatedAt - createdAt for VALIDATED records,
     * since the model has no explicit submission timestamp. Null if no data validated yet.
     */
    private Double averageValidationDelayDays;
}
