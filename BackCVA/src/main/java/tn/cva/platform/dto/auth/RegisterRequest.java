package tn.cva.platform.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import tn.cva.platform.domain.enums.UserRole;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Le prénom est requis")
    @Size(max = 100)
    private String firstName;

    @NotBlank(message = "Le nom est requis")
    @Size(max = 100)
    private String lastName;

    @NotBlank(message = "L'e-mail est requis")
    @Email(message = "Format d'e-mail invalide")
    private String email;

    @Size(max = 20)
    private String phone;

    private UserRole role;

    private Long ipccSectorId;
}
