package tn.cva.platform.dto.sig;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Agregation d'une valeur ventilee sur un territoire, pour un flux et une unite donnes.
 * Un flux/unite distinct par entree : ne JAMAIS sommer entre unites differentes
 * (ex: GWh + tonnes), cf. exploration Etape 0.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SigFluxAggregateDto {
    private Long fluxId;
    private String fluxCode;
    private String fluxName;
    private String unit;
    private BigDecimal totalValue;
    private int declarationCount;
}
