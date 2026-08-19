package tn.cva.platform.dto.insights;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TopFluxDto {
    private String fluxCode;
    private String fluxName;
    private long declarationCount;
}
