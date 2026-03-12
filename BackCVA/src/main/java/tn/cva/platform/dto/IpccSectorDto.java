package tn.cva.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for IPCC/GIEC Sector.
 * Used for regulatory inventory structure (UNFCCC/BTR compliance).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class IpccSectorDto {

    private Long id;

    @NotBlank(message = "Code is required")
    @Size(max = 10, message = "Code must not exceed 10 characters")
    private String code;

    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name must not exceed 100 characters")
    private String name;

    @Size(max = 100, message = "French name must not exceed 100 characters")
    private String nameFr;

    private String description;

    private boolean active = true;
}
