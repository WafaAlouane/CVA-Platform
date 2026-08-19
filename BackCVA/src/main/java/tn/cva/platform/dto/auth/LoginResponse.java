package tn.cva.platform.dto.auth;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponse {

    private String token;
    private String type = "Bearer";
    private Long id;
    private String email;
    private String firstName;
    private String lastName;
    private String role;
    private Boolean mustChangePassword;

    public LoginResponse(String token, Long id, String email, String firstName, String lastName, String role,
                          Boolean mustChangePassword) {
        this.token = token;
        this.id = id;
        this.email = email;
        this.firstName = firstName;
        this.lastName = lastName;
        this.role = role;
        this.mustChangePassword = mustChangePassword;
    }
}
