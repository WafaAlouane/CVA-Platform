package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.UserDto;
import tn.cva.platform.dto.auth.ChangePasswordRequest;
import tn.cva.platform.dto.auth.LoginRequest;
import tn.cva.platform.dto.auth.LoginResponse;
import tn.cva.platform.dto.auth.RegisterRequest;
import tn.cva.platform.service.AuthService;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    /**
     * Création d'un compte utilisateur — réservé aux SUPERADMIN.
     * Le nouvel utilisateur est créé avec le rôle ACTOR_A et active=false.
     * Un SUPERADMIN devra l'activer via PATCH /api/users/{id}/toggle-active.
     */
    @PostMapping("/register")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<UserDto> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    /**
     * L'utilisateur authentifié change son propre mot de passe (ancien mot de passe requis).
     */
    @PutMapping("/change-password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                                Authentication authentication) {
        authService.changePassword(authentication.getName(), request);
        return ResponseEntity.noContent().build();
    }
}
