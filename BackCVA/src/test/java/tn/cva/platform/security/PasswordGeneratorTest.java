package tn.cva.platform.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.RepeatedTest;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Tests unitaires du générateur de mot de passe temporaire (aucune dépendance,
 * aucune base de données). Vérifie les propriétés attendues plutôt qu'une
 * valeur exacte, puisque le mot de passe est aléatoire par construction.
 */
class PasswordGeneratorTest {

    private final PasswordGenerator generator = new PasswordGenerator();

    @RepeatedTest(20)
    void generate_shouldProduceAPasswordOfExpectedLength() {
        String password = generator.generate();

        assertThat(password.length()).isBetween(10, 12);
    }

    @RepeatedTest(20)
    void generate_shouldContainAtLeastOneUppercaseDigitAndSpecialChar() {
        String password = generator.generate();

        assertThat(password).matches(p -> p.chars().anyMatch(Character::isUpperCase));
        assertThat(password).matches(p -> p.chars().anyMatch(Character::isDigit));
        assertThat(password).matches(p -> p.chars().anyMatch(c -> "!@#$%&*-_+=".indexOf(c) >= 0));
    }

    @Test
    void generate_calledTwice_shouldReturnDifferentPasswords() {
        // Test probabiliste, mais avec un espace de tirage large (SecureRandom sur ~12
        // caractères) la probabilité de collision est négligeable pour un test unitaire.
        String first = generator.generate();
        String second = generator.generate();

        assertThat(first).isNotEqualTo(second);
    }
}
