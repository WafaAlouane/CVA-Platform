package tn.cva.platform.dto.territory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.cva.platform.domain.enums.TerritoryType;

/**
 * DTO for Territory entity.
 * Used for read-only operations - territories are seeded from CSV, not created manually.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TerritoryDto {

    private Long id;

    @NotBlank(message = "Code is required")
    @Size(max = 50)
    private String code;

    @NotBlank(message = "Name is required")
    @Size(max = 255)
    private String name;

    private TerritoryType type;

    private Long parentId;
    private String parentName;
    private String parentCode;

    // Geographic data
    private Double superficie;
    private Integer population;
    private Integer nbCommunes;

    private String description;
    
    // Hierarchy info
    private Long countryId;
    private String countryCode;
    private String countryName;
}
