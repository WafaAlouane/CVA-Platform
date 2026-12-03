package tn.cva.platform.security;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

class LoginAttemptServiceTest {

    private LoginAttemptService newService(int maxAttempts, long lockoutMinutes) {
        LoginAttemptService service = new LoginAttemptService();
        ReflectionTestUtils.setField(service, "maxAttempts", maxAttempts);
        ReflectionTestUtils.setField(service, "lockoutMinutes", lockoutMinutes);
        return service;
    }

    @Test
    void locksAccountAfterMaxFailedAttempts() {
        LoginAttemptService service = newService(3, 15L);
        String email = "test@cva.tn";

        assertThat(service.isBlocked(email)).isFalse();

        service.loginFailed(email);
        service.loginFailed(email);
        assertThat(service.isBlocked(email)).isFalse();

        service.loginFailed(email);
        assertThat(service.isBlocked(email)).isTrue();
    }

    @Test
    void successfulLoginResetsCounter() {
        LoginAttemptService service = newService(3, 15L);
        String email = "test2@cva.tn";

        service.loginFailed(email);
        service.loginFailed(email);
        service.loginSucceeded(email);
        service.loginFailed(email);
        service.loginFailed(email);

        assertThat(service.isBlocked(email)).isFalse();
    }

    @Test
    void keyIsCaseInsensitive() {
        LoginAttemptService service = newService(2, 15L);

        service.loginFailed("User@Cva.tn");
        service.loginFailed("user@cva.tn");

        assertThat(service.isBlocked("USER@CVA.TN")).isTrue();
    }
}
