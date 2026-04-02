package tn.cva.platform.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.cva.platform.domain.enums.PosteL4;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InstallationBilanLineDto {

    private Long id;

    @NotNull(message = "Poste is required")
    private PosteL4 poste;

    private String posteName;

    @NotNull(message = "Flux ID is required")
    private Long fluxId;

    private String fluxName;

    @NotNull(message = "Unit is required")
    private String unit;

    @NotNull(message = "Quantity is required")
    @PositiveOrZero(message = "Quantity cannot be negative")
    private BigDecimal quantity;

    private String comment;
}
