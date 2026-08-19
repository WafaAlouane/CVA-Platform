package tn.cva.platform.security;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * Génère des mots de passe temporaires aléatoires pour les nouveaux comptes
 * (créés par un admin, communiqués par e-mail, à changer à la première connexion).
 */
@Component
public class PasswordGenerator {

    private static final String UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final String LOWERCASE = "abcdefghijkmnopqrstuvwxyz";
    private static final String DIGITS = "23456789";
    private static final String SPECIAL = "!@#$%&*-_+=";
    private static final String ALL_CHARS = UPPERCASE + LOWERCASE + DIGITS + SPECIAL;
    private static final int MIN_LENGTH = 10;
    private static final int MAX_LENGTH = 12;

    private final SecureRandom secureRandom = new SecureRandom();

    public String generate() {
        int length = MIN_LENGTH + secureRandom.nextInt(MAX_LENGTH - MIN_LENGTH + 1);

        char[] password = new char[length];
        password[0] = randomChar(UPPERCASE);
        password[1] = randomChar(DIGITS);
        password[2] = randomChar(SPECIAL);

        for (int i = 3; i < length; i++) {
            password[i] = randomChar(ALL_CHARS);
        }

        shuffle(password);
        return new String(password);
    }

    private char randomChar(String source) {
        return source.charAt(secureRandom.nextInt(source.length()));
    }

    private void shuffle(char[] chars) {
        for (int i = chars.length - 1; i > 0; i--) {
            int j = secureRandom.nextInt(i + 1);
            char tmp = chars[i];
            chars[i] = chars[j];
            chars[j] = tmp;
        }
    }
}
