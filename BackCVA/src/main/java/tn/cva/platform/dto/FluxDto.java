package tn.cva.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for Flux entity.
 * Includes IPCC sector reference for regulatory classification and
 * ventilation requirement flags for L1/L2/L3/L4 breakdowns.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FluxDto {

    private Long id;

    @NotBlank(message = "Code is required")
    @Size(max = 50)
    private String code;

    @NotBlank(message = "Name is required")
    @Size(max = 100)
    private String name;

    @NotBlank(message = "Unit is required")
    @Size(max = 50)
    private String unit;

    private String description;

    /**
     * IPCC sector ID for regulatory classification.
     * Required when creating/updating a flux.
     */
    @NotNull(message = "IPCC Sector is required for BTR compliance")
    private Long ipccSectorId;

    /**
     * IPCC sector code (read-only, populated from relationship).
     */
    private String ipccSectorCode;

    /**
     * IPCC sector name (read-only, populated from relationship).
     */
    private String ipccSectorName;

    /**
     * Whether territorial breakdown (L1) is required.
     * When true, data must include TERRITORY ventilation lines summing to L0.
     */
    private boolean requiresL1;

    /**
     * Whether economic sector breakdown (L2) is required.
     * When true, data must include SECTOR ventilation lines summing to L0.
     */
    private boolean requiresL2;

    /**
     * Whether technology breakdown (L3) is required.
     * When true, data must include TECHNOLOGY ventilation lines summing to L0.
     */
    private boolean requiresL3;

    /**
     * Whether installation/site breakdown (L4) is required.
     * Reserved for future use.
     */
    private boolean requiresL4;
}
