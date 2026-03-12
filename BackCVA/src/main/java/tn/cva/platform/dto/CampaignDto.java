package tn.cva.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.cva.platform.domain.enums.CampaignStatus;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CampaignDto {

    private Long id;

    @NotNull(message = "Year is required")
    private Integer year;

    @NotBlank(message = "Name is required")
    @Size(max = 100)
    private String name;

    private CampaignStatus status;

    private String description;

    private Long createdById;
    private String createdByName;
}
