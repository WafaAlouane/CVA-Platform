package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.UpdateUserRequest;
import tn.cva.platform.dto.UserDto;
import tn.cva.platform.service.UserService;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class UserController {

    private final UserService userService;

    // -------------------------------------------------------------------------
    // Endpoints accessibles à l'utilisateur connecté (peu importe son rôle)
    // -------------------------------------------------------------------------

    /** Retourne le profil de l'utilisateur actuellement connecté. */
    @GetMapping("/me")
    public ResponseEntity<UserDto> getMe(Authentication authentication) {
        return ResponseEntity.ok(userService.getMe(authentication.getName()));
    }

    /** L'utilisateur connecté met à jour ses propres données (firstName, lastName, phone). */
    @PatchMapping("/me")
    public ResponseEntity<UserDto> updateMe(Authentication authentication,
                                            @RequestBody UpdateUserRequest request) {
        return ResponseEntity.ok(userService.updateMe(authentication.getName(), request));
    }

    // -------------------------------------------------------------------------
    // Endpoints réservés aux SUPERADMIN et PFN
    // -------------------------------------------------------------------------

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<Page<UserDto>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        return ResponseEntity.ok(userService.getAllUsers(pageable));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<UserDto> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUserById(id));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<UserDto> updateUser(@PathVariable Long id,
                                              @RequestBody UpdateUserRequest request,
                                              Authentication authentication) {
        return ResponseEntity.ok(userService.updateUser(id, request, authentication.getName()));
    }

    @PatchMapping("/{id}/toggle-active")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<UserDto> toggleActive(@PathVariable Long id) {
        return ResponseEntity.ok(userService.toggleActive(id));
    }

    /** Génère de nouveaux identifiants temporaires pour un utilisateur et les renvoie par e-mail. */
    @PostMapping("/{id}/reset-credentials")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<UserDto> resetCredentials(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(userService.resetCredentials(id, authentication.getName()));
    }

    /** Suppression logique d'un utilisateur (deletedAt). */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<Void> softDelete(@PathVariable Long id, Authentication authentication) {
        userService.softDeleteUser(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
