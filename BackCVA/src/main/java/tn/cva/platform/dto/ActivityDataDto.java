package tn.cva.platform.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.cva.platform.domain.enums.DataMethod;
import tn.cva.platform.domain.enums.DataStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActivityDataDto {

    private Long id;

    @NotNull(message = "Campaign ID is required")
    private Long campaignId;

    private Integer campaignYear;
    private String campaignName;

    @NotNull(message = "Flux ID is required")
    private Long fluxId;

    private String fluxName;
    private String fluxUnit;

    /** Valeur nationale totale (L0) */
    @NotNull(message = "Value L0 is required")
    @PositiveOrZero(message = "Value L0 cannot be negative")
    private BigDecimal valueL0;

    @NotNull(message = "Unit is required")
    private String unit;

    /** Méthode de collecte (Production, Importation, Exportation...) */
    private DataMethod method;

    /** Description libre de la saisie */
    private String description;

    /** Source documentaire de référence */
    private String source;

    private DataStatus status;

    private String comment;

    private List<VentilationLineDto> ventilations = new ArrayList<>();


    private Long createdById;
    private String createdByName;

    private Long validatedById;
    private String validatedByName;
    private LocalDateTime validatedAt;
}
