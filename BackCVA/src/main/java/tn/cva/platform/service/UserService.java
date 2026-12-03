package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.UserRole;
import tn.cva.platform.dto.UpdateUserRequest;
import tn.cva.platform.dto.UserDto;
import tn.cva.platform.exception.DuplicateResourceException;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.security.PasswordGenerator;

import java.time.LocalDateTime;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordGenerator passwordGenerator;
    private final EmailService emailService;
    private final AuditLogService auditLogService;

    public Page<UserDto> getAllUsers(Pageable pageable) {
        return userRepository.findAllByDeletedAtIsNull(pageable).map(this::toDto);
    }

    public UserDto getUserById(Long id) {
        return toDto(findById(id));
    }

    /** Retourne le profil de l'utilisateur identifié par son email (extrait du JWT). */
    public UserDto getMe(String email) {
        return toDto(findByEmail(email));
    }

    private static final Set<UserRole> SUPERADMIN_ONLY_ROLES = Set.of(UserRole.SUPERADMIN, UserRole.PFN);

    /** Mise à jour par un admin — peut changer firstName, lastName, phone, active et role. */
    @Transactional
    public UserDto updateUser(Long id, UpdateUserRequest request, String callerEmail) {
        User caller = findByEmail(callerEmail);
        User user = findById(id);
        applyUpdates(user, request, caller);
        userRepository.save(user);
        return toDto(user);
    }

    /** Mise à jour du profil par l'utilisateur lui-même — active non modifiable. */
    @Transactional
    public UserDto updateMe(String email, UpdateUserRequest request) {
        User user = findByEmail(email);
        if (request.getFirstName() != null) user.setFirstName(request.getFirstName());
        if (request.getLastName() != null) user.setLastName(request.getLastName());
        if (request.getEmail() != null && !request.getEmail().equals(user.getEmail())) {
            if (userRepository.existsByEmail(request.getEmail())) {
                throw new DuplicateResourceException("Un compte avec cet e-mail existe déjà");
            }
            user.setEmail(request.getEmail());
        }
        if (request.getPhone() != null) user.setPhone(request.getPhone());
        userRepository.save(user);
        return toDto(user);
    }

    @Transactional
    public UserDto toggleActive(Long id) {
        User user = findById(id);
        if (user.getRole() == UserRole.SUPERADMIN && user.getActive()) {
            long activeSuperadmins = userRepository.countByRoleAndActiveTrueAndDeletedAtIsNull(UserRole.SUPERADMIN);
            if (activeSuperadmins <= 1) {
                throw new IllegalStateException(
                        "Impossible de désactiver le dernier SUPERADMIN actif");
            }
        }
        user.setActive(!user.getActive());
        userRepository.save(user);
        return toDto(user);
    }

    /**
     * Réinitialise les identifiants d'un utilisateur : génère un nouveau mot de passe
     * temporaire, force must_change_password à true, renvoie les identifiants par e-mail.
     * Couvre le cas d'un échec d'envoi silencieux à la création (EmailService est @Async)
     * ou d'un utilisateur ayant perdu son mot de passe temporaire avant sa première connexion.
     */
    @Transactional
    public UserDto resetCredentials(Long id, String callerEmail) {
        User caller = findByEmail(callerEmail);
        User target = findById(id);

        if (target.getId().equals(caller.getId())) {
            throw new IllegalArgumentException(
                    "Utilisez le changement de mot de passe depuis votre profil");
        }

        if (target.getRole() == UserRole.SUPERADMIN && caller.getRole() != UserRole.SUPERADMIN) {
            throw new AccessDeniedException(
                    "Seul un SUPERADMIN peut réinitialiser les identifiants d'un SUPERADMIN");
        }

        String tempPassword = passwordGenerator.generate();
        target.setPassword(passwordEncoder.encode(tempPassword));
        target.setMustChangePassword(true);
        userRepository.save(target);

        try {
            emailService.sendCredentials(target.getEmail(), tempPassword, target.getRole());
        } catch (Exception e) {
            log.warn("Impossible de déclencher l'envoi de l'e-mail de réinitialisation à {} : {}",
                    target.getEmail(), e.getMessage(), e);
        }

        return toDto(target);
    }

    /**
     * Suppression logique d'un utilisateur : marque deletedAt, ne supprime aucune ligne.
     * Reprend les gardes anti-escalade de resetCredentials et anti-dernier-SUPERADMIN de toggleActive.
     */
    @Transactional
    public UserDto softDeleteUser(Long id, String callerEmail) {
        User caller = findByEmail(callerEmail);
        User target = findById(id);

        if (target.getId().equals(caller.getId())) {
            throw new IllegalArgumentException(
                    "Vous ne pouvez pas supprimer votre propre compte");
        }

        if (target.getRole() == UserRole.SUPERADMIN && caller.getRole() != UserRole.SUPERADMIN) {
            throw new AccessDeniedException(
                    "Seul un SUPERADMIN peut supprimer un SUPERADMIN");
        }

        if (target.getRole() == UserRole.SUPERADMIN && target.getActive()) {
            long activeSuperadmins = userRepository.countByRoleAndActiveTrueAndDeletedAtIsNull(UserRole.SUPERADMIN);
            if (activeSuperadmins <= 1) {
                throw new IllegalStateException(
                        "Impossible de supprimer le dernier SUPERADMIN actif");
            }
        }

        UserDto oldValue = toDto(target);
        target.setDeletedAt(LocalDateTime.now());
        userRepository.save(target);

        auditLogService.logDelete("User", target.getId(), oldValue, caller.getId());

        return toDto(target);
    }

    // -------------------------------------------------------------------------
    // Méthodes privées
    // -------------------------------------------------------------------------

    private void applyUpdates(User user, UpdateUserRequest request, User caller) {
        if (request.getFirstName() != null) user.setFirstName(request.getFirstName());
        if (request.getLastName() != null) user.setLastName(request.getLastName());
        if (request.getPhone() != null) user.setPhone(request.getPhone());
        if (request.getActive() != null) user.setActive(request.getActive());
        if (request.getRole() != null) {
            if (SUPERADMIN_ONLY_ROLES.contains(request.getRole())
                    && caller.getRole() != UserRole.SUPERADMIN) {
                throw new AccessDeniedException(
                        "Seul un SUPERADMIN peut assigner le rôle " + request.getRole());
            }
            user.setRole(request.getRole());
        }
    }

    private User findById(Long id) {
        return userRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé avec l'id: " + id));
    }

    private User findByEmail(String email) {
        return userRepository.findByEmailAndDeletedAtIsNull(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé : " + email));
    }

    private UserDto toDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setEmail(user.getEmail());
        dto.setFirstName(user.getFirstName());
        dto.setLastName(user.getLastName());
        dto.setRole(user.getRole());
        dto.setActive(user.getActive());
        dto.setPhone(user.getPhone());
        dto.setOrganizationId(user.getOrganization() != null ? user.getOrganization().getId() : null);
        dto.setCreatedAt(user.getCreatedAt());
        dto.setUpdatedAt(user.getUpdatedAt());
        return dto;
    }
}
