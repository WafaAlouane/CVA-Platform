package tn.cva.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for Activity Sector.
 * Used for L2 ventilation allocation (economic/usage distribution).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActivitySectorDto {

    private Long id;

    @NotBlank(message = "Code is required")
    @Size(max = 50, message = "Code must not exceed 50 characters")
    private String code;

    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name must not exceed 100 characters")
    private String name;

    private String description;

    private boolean active = true;
}
