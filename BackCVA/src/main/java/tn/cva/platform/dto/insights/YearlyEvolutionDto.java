package tn.cva.platform.dto.insights;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class YearlyEvolutionDto {
    private Integer year;
    private long declarationCount;
    private double validationRate;
}
