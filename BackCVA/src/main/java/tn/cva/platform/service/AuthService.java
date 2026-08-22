package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.IpccSector;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.UserRole;
import tn.cva.platform.dto.UserDto;
import tn.cva.platform.dto.auth.ChangePasswordRequest;
import tn.cva.platform.dto.auth.LoginRequest;
import tn.cva.platform.dto.auth.LoginResponse;
import tn.cva.platform.dto.auth.RegisterRequest;
import tn.cva.platform.exception.AccountLockedException;
import tn.cva.platform.exception.DuplicateResourceException;
import tn.cva.platform.repository.IpccSectorRepository;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.security.JwtUtil;
import tn.cva.platform.security.LoginAttemptService;
import tn.cva.platform.security.PasswordGenerator;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final IpccSectorRepository ipccSectorRepository;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;
    private final PasswordGenerator passwordGenerator;
    private final EmailService emailService;
    private final LoginAttemptService loginAttemptService;

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String key = request.getEmail();

        if (loginAttemptService.isBlocked(key)) {
            throw new AccountLockedException(
                    "Trop de tentatives de connexion echouees. Reessayez dans "
                            + loginAttemptService.getLockoutMinutes() + " minutes.");
        }

        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );
        } catch (BadCredentialsException ex) {
            loginAttemptService.loginFailed(key);
            throw ex;
        }

        loginAttemptService.loginSucceeded(key);

        // Le principal est deja charge par CustomUserDetailsService — pas besoin d'un 2e appel DB
        UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        String token = jwtUtil.generateToken(userDetails);

        return new LoginResponse(
                token,
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getRole().name(),
                user.getMustChangePassword()
        );
    }

    /**
     * Création d'un compte par un ADMIN. Le nouvel utilisateur est inactif
     * jusqu'à activation explicite. Le rôle est celui fourni dans la requête
     * (SUPERADMIN peut tout créer, PFN est restreint côté frontend et RoleGuard).
     * Si aucun rôle n'est fourni, ACTOR_A est appliqué par défaut.
     * Pour le rôle PFS, un secteur IPCC doit être fourni via ipccSectorId.
     * Le mot de passe n'est plus saisi par l'admin : il est généré aléatoirement
     * côté serveur et l'utilisateur doit le changer à sa première connexion.
     */
    @Transactional
    public UserDto register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Un compte avec cet e-mail existe déjà");
        }

        String tempPassword = passwordGenerator.generate();

        User user = new User();
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(tempPassword));
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPhone(request.getPhone());
        user.setActive(false);
        user.setMustChangePassword(true);

        UserRole role = request.getRole() != null ? request.getRole() : UserRole.ACTOR_A;
        user.setRole(role);

        if (role == UserRole.PFS && request.getIpccSectorId() != null) {
            IpccSector sector = ipccSectorRepository.findById(request.getIpccSectorId())
                    .orElseThrow(() -> new RuntimeException(
                            "Secteur IPCC introuvable : id=" + request.getIpccSectorId()));
            user.setIpccSector(sector);
        }

        userRepository.save(user);

        try {
            emailService.sendCredentials(user.getEmail(), tempPassword, role);
        } catch (Exception e) {
            // L'envoi est asynchrone (@Async) : ce catch ne couvre que le déclenchement,
            // pas l'échec SMTP proprement dit (déjà géré et loggé dans EmailService).
            log.warn("Impossible de déclencher l'envoi de l'e-mail d'identifiants à {} : {}",
                    user.getEmail(), e.getMessage(), e);
        }

        return toDto(user);
    }

    /**
     * L'utilisateur authentifié change son propre mot de passe.
     * Nécessite l'ancien mot de passe. Repasse must_change_password à false.
     */
    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur introuvable"));

        if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Ancien mot de passe incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);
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
        return dto;
    }
}
