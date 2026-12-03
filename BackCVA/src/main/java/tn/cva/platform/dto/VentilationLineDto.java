package tn.cva.platform.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.cva.platform.domain.enums.VentilationDimension;

import java.math.BigDecimal;

/**
 * DTO for VentilationLine.
 * 
 * For L2 ventilation (dimension=SECTOR), use activitySectorId which references ActivitySector.
 * This is different from IpccSector which is used for Flux classification.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VentilationLineDto {

    private Long id;

    @NotNull(message = "Dimension is required")
    private VentilationDimension dimension;

    @NotNull(message = "Value is required")
    @PositiveOrZero(message = "Value must be zero or positive")
    private BigDecimal value;

    private BigDecimal percentage;

    // Only ONE of these should be set depending on dimension
    
    // L1 - Territory dimension
    private Long territoryId;
    private String territoryName;
    private String territoryCode;

    // L2 - Activity Sector dimension (NOT IPCC sector)
    private Long activitySectorId;
    private String activitySectorName;
    private String activitySectorCode;
    
    // Legacy field names for backward compatibility on frontend
    // These map to activitySector fields
    private Long sectorId;
    private String sectorName;
    private String sectorCode;

    // L3 - Technology dimension
    private Long technologyId;
    private String technologyName;
    private String technologyCode;

    private String comment;
    
    /**
     * Get the effective activity sector ID (supports both old and new field names).
     */
    public Long getEffectiveActivitySectorId() {
        return activitySectorId != null ? activitySectorId : sectorId;
    }
}
