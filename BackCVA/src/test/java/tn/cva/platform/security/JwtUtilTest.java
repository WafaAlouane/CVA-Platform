package tn.cva.platform.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Collections;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Tests unitaires purs (pas de contexte Spring) pour JwtUtil.
 * Les champs @Value sont injectés manuellement via ReflectionTestUtils,
 * ce qui garde le test rapide et indépendant de la configuration applicative.
 */
class JwtUtilTest {

    private JwtUtil jwtUtil;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        // Secret de test : au moins 256 bits requis par HS512 (voir Keys.hmacShaKeyFor).
        ReflectionTestUtils.setField(jwtUtil, "secret", "test-secret-key-for-unit-tests-only-must-be-long-enough-32b");
        ReflectionTestUtils.setField(jwtUtil, "expiration", 86_400_000L); // 24h
        ReflectionTestUtils.setField(jwtUtil, "issuer", "cva-platform-test");
    }

    private UserDetails userDetails(String email) {
        return new User(email, "irrelevant-password", Collections.emptyList());
    }

    @Test
    void generateToken_thenValidateToken_shouldSucceed() {
        String token = jwtUtil.generateToken(userDetails("admin@cva.tn"));

        assertThat(token).isNotBlank();
        assertThat(jwtUtil.validateToken(token)).isTrue();
    }

    @Test
    void getUsernameFromToken_shouldReturnTheSubjectUsedAtGeneration() {
        String token = jwtUtil.generateToken(userDetails("pfn@cva.tn"));

        assertThat(jwtUtil.getUsernameFromToken(token)).isEqualTo("pfn@cva.tn");
    }

    @Test
    void validateToken_withMalformedToken_shouldReturnFalse() {
        assertThat(jwtUtil.validateToken("this-is-not-a-jwt")).isFalse();
    }

    @Test
    void validateToken_withTokenSignedByAnotherSecret_shouldReturnFalse() {
        String token = jwtUtil.generateToken(userDetails("admin@cva.tn"));

        // Un autre JwtUtil avec un secret différent ne doit jamais valider ce token
        // (sinon la signature JWT ne protège rien).
        JwtUtil otherJwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(otherJwtUtil, "secret", "a-completely-different-secret-key-for-this-specific-test-32b");
        ReflectionTestUtils.setField(otherJwtUtil, "expiration", 86_400_000L);
        ReflectionTestUtils.setField(otherJwtUtil, "issuer", "cva-platform-test");

        assertThat(otherJwtUtil.validateToken(token)).isFalse();
    }

    @Test
    void validateToken_withExpiredToken_shouldReturnFalse() {
        ReflectionTestUtils.setField(jwtUtil, "expiration", -1_000L); // déjà expiré à la génération
        String token = jwtUtil.generateToken(userDetails("admin@cva.tn"));

        assertThat(jwtUtil.validateToken(token)).isFalse();
    }
}
