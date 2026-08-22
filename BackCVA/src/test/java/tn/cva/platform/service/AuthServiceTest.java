package tn.cva.platform.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import tn.cva.platform.domain.enums.UserRole;
import tn.cva.platform.dto.UserDto;
import tn.cva.platform.dto.auth.ChangePasswordRequest;
import tn.cva.platform.dto.auth.LoginRequest;
import tn.cva.platform.dto.auth.LoginResponse;
import tn.cva.platform.dto.auth.RegisterRequest;
import tn.cva.platform.exception.DuplicateResourceException;
import tn.cva.platform.repository.IpccSectorRepository;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.security.JwtUtil;
import tn.cva.platform.security.LoginAttemptService;
import tn.cva.platform.security.PasswordGenerator;

import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Tests unitaires du service d'authentification, avec toutes les dépendances
 * mockées (aucune base de données, aucun contexte Spring — rapide et isolé).
 * Couvre les 3 chemins métier de AuthService : login, register, changePassword.
 */
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private UserRepository userRepository;
    @Mock
    private IpccSectorRepository ipccSectorRepository;
    @Mock
    private JwtUtil jwtUtil;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private PasswordGenerator passwordGenerator;
    @Mock
    private EmailService emailService;
    @Mock
    private LoginAttemptService loginAttemptService;

    @InjectMocks
    private AuthService authService;

    private tn.cva.platform.domain.User existingUser;

    @BeforeEach
    void setUp() {
        existingUser = new tn.cva.platform.domain.User();
        existingUser.setId(1L);
        existingUser.setEmail("admin@cva.tn");
        existingUser.setPassword("$2a$10$encodedHash");
        existingUser.setFirstName("Admin");
        existingUser.setLastName("CVA");
        existingUser.setRole(UserRole.SUPERADMIN);
        existingUser.setActive(true);
        existingUser.setMustChangePassword(false);
    }

    // ---------------------------------------------------------------
    // login()
    // ---------------------------------------------------------------

    @Test
    void login_withValidCredentials_shouldReturnTokenAndUserInfo() {
        LoginRequest request = new LoginRequest("admin@cva.tn", "correct-password");
        UserDetails principal = new User("admin@cva.tn", "irrelevant", Collections.emptyList());
        Authentication authentication = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());

        when(loginAttemptService.isBlocked("admin@cva.tn")).thenReturn(false);
        when(authenticationManager.authenticate(any())).thenReturn(authentication);
        when(userRepository.findByEmail("admin@cva.tn")).thenReturn(Optional.of(existingUser));
        when(jwtUtil.generateToken(principal)).thenReturn("fake-jwt-token");

        LoginResponse response = authService.login(request);

        assertThat(response.getToken()).isEqualTo("fake-jwt-token");
        assertThat(response.getEmail()).isEqualTo("admin@cva.tn");
        assertThat(response.getRole()).isEqualTo("SUPERADMIN");
        assertThat(response.getMustChangePassword()).isFalse();
    }

    @Test
    void login_whenAuthenticatedUserMissingFromDb_shouldThrow() {
        LoginRequest request = new LoginRequest("ghost@cva.tn", "password");
        UserDetails principal = new User("ghost@cva.tn", "irrelevant", Collections.emptyList());
        Authentication authentication = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());

        when(loginAttemptService.isBlocked("ghost@cva.tn")).thenReturn(false);
        when(authenticationManager.authenticate(any())).thenReturn(authentication);
        when(userRepository.findByEmail("ghost@cva.tn")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("introuvable");
    }

    // ---------------------------------------------------------------
    // register()
    // ---------------------------------------------------------------

    @Test
    void register_withNewEmail_shouldCreateInactiveUserWithGeneratedPassword() {
        RegisterRequest request = new RegisterRequest();
        request.setFirstName("Nouvel");
        request.setLastName("Utilisateur");
        request.setEmail("nouveau@cva.tn");

        when(userRepository.existsByEmail("nouveau@cva.tn")).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn("Tmp!Pass123");
        when(passwordEncoder.encode("Tmp!Pass123")).thenReturn("$2a$10$encoded");

        UserDto dto = authService.register(request);

        assertThat(dto.getEmail()).isEqualTo("nouveau@cva.tn");
        assertThat(dto.getRole()).isEqualTo(UserRole.ACTOR_A); // rôle par défaut
        assertThat(dto.getActive()).isFalse();                 // inactif tant que non activé par un admin

        verify(userRepository).save(any(tn.cva.platform.domain.User.class));
        verify(emailService).sendCredentials(eq("nouveau@cva.tn"), eq("Tmp!Pass123"), eq(UserRole.ACTOR_A));
    }

    @Test
    void register_withExistingEmail_shouldThrowDuplicateResourceException() {
        RegisterRequest request = new RegisterRequest();
        request.setFirstName("Existe");
        request.setLastName("Deja");
        request.setEmail("admin@cva.tn");

        when(userRepository.existsByEmail("admin@cva.tn")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(DuplicateResourceException.class);

        verify(userRepository, never()).save(any());
    }

    @Test
    void register_whenEmailSendingFails_shouldStillCreateTheUser() {
        // L'envoi d'e-mail est best-effort : une erreur ne doit jamais faire échouer
        // la création du compte (voir le commentaire dans AuthService.register).
        RegisterRequest request = new RegisterRequest();
        request.setFirstName("Nouvel");
        request.setLastName("Utilisateur");
        request.setEmail("nouveau@cva.tn");

        when(userRepository.existsByEmail("nouveau@cva.tn")).thenReturn(false);
        when(passwordGenerator.generate()).thenReturn("Tmp!Pass123");
        when(passwordEncoder.encode(anyString())).thenReturn("$2a$10$encoded");
        doThrow(new RuntimeException("SMTP down")).when(emailService)
                .sendCredentials(anyString(), anyString(), any(UserRole.class));

        UserDto dto = authService.register(request);

        assertThat(dto.getEmail()).isEqualTo("nouveau@cva.tn");
        verify(userRepository).save(any(tn.cva.platform.domain.User.class));
    }

    // ---------------------------------------------------------------
    // changePassword()
    // ---------------------------------------------------------------

    @Test
    void changePassword_withCorrectOldPassword_shouldUpdateAndClearMustChangeFlag() {
        existingUser.setMustChangePassword(true);
        ChangePasswordRequest request = new ChangePasswordRequest("old-pass", "new-secure-pass");

        when(userRepository.findByEmail("admin@cva.tn")).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.matches("old-pass", existingUser.getPassword())).thenReturn(true);
        when(passwordEncoder.encode("new-secure-pass")).thenReturn("$2a$10$newEncoded");

        authService.changePassword("admin@cva.tn", request);

        assertThat(existingUser.getPassword()).isEqualTo("$2a$10$newEncoded");
        assertThat(existingUser.getMustChangePassword()).isFalse();
        verify(userRepository).save(existingUser);
    }

    @Test
    void changePassword_withWrongOldPassword_shouldThrowAndNotSave() {
        ChangePasswordRequest request = new ChangePasswordRequest("wrong-old-pass", "new-secure-pass");

        when(userRepository.findByEmail("admin@cva.tn")).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.matches("wrong-old-pass", existingUser.getPassword())).thenReturn(false);

        assertThatThrownBy(() -> authService.changePassword("admin@cva.tn", request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("incorrect");

        verify(userRepository, never()).save(any());
    }
}
