package tn.cva.platform.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Protection anti brute-force sur /api/auth/login : verrouille temporairement
 * un compte apres un nombre de tentatives de connexion echouees consecutives.
 *
 * Implementation en memoire (pas de Redis/base de donnees) : suffisant pour
 * une seule instance de l'application. Un redemarrage reinitialise les
 * compteurs - compromis assume pour rester simple, comme le suivi de derive
 * des modeles IA (coherence/monitoring.py).
 *
 * Limite connue : le verrou est par compte (email), pas par IP. Quelqu'un
 * de malveillant pourrait donc volontairement bloquer temporairement le
 * compte d'un tiers en enchainant des mots de passe faux. Un verrou combine
 * IP + compte serait plus robuste mais sort du scope "simple" vise ici.
 */
@Slf4j
@Component
public class LoginAttemptService {

    @Value("${auth.login.max-attempts:5}")
    private int maxAttempts;

    @Value("${auth.login.lockout-minutes:15}")
    private long lockoutMinutes;

    private final ConcurrentHashMap<String, Attempt> attempts = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        String k = normalize(key);
        Attempt attempt = attempts.get(k);
        if (attempt == null || attempt.lockedUntil == null) {
            return false;
        }
        if (Instant.now().isBefore(attempt.lockedUntil)) {
            return true;
        }
        // Verrou expire : on repart de zero pour ce compte
        attempts.remove(k);
        return false;
    }

    public void loginFailed(String key) {
        String k = normalize(key);
        attempts.compute(k, (ignored, current) -> {
            Attempt attempt = current != null ? current : new Attempt();
            attempt.failedCount++;
            if (attempt.failedCount >= maxAttempts) {
                attempt.lockedUntil = Instant.now().plusSeconds(lockoutMinutes * 60);
                log.warn("Compte verrouille temporairement apres {} tentatives de connexion echouees : {}",
                        attempt.failedCount, k);
            }
            return attempt;
        });
    }

    public void loginSucceeded(String key) {
        attempts.remove(normalize(key));
    }

    public long getLockoutMinutes() {
        return lockoutMinutes;
    }

    private String normalize(String key) {
        return key == null ? "" : key.trim().toLowerCase();
    }

    private static class Attempt {
        int failedCount = 0;
        Instant lockedUntil;
    }
}
