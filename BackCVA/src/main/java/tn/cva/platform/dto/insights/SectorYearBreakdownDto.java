package tn.cva.platform.dto.insights;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SectorYearBreakdownDto {
    private Integer year;
    private String ipccSectorCode;
    private String ipccSectorName;
    private long declarationCount;
}
