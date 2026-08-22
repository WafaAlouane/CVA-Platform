package tn.cva.platform.exception;

/**
 * Leve quand un compte est temporairement verrouille suite a trop de
 * tentatives de connexion echouees (voir LoginAttemptService).
 */
public class AccountLockedException extends RuntimeException {
    public AccountLockedException(String message) {
        super(message);
    }
}
