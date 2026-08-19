package tn.cva.platform.exception;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Vérifie que chaque exception métier est bien traduite par le
 * @RestControllerAdvice en le code HTTP attendu par le frontend
 * (le frontend distingue notamment 404 / 409 / 403 pour son affichage).
 */
class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void duplicateResourceException_shouldMapTo409Conflict() {
        ResponseEntity<Map<String, Object>> response =
                handler.handleDuplicateResource(new DuplicateResourceException("Doublon détecté"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody()).containsEntry("message", "Doublon détecté");
    }

    @Test
    void resourceNotFoundException_shouldMapTo404NotFound() {
        ResponseEntity<Map<String, Object>> response =
                handler.handleResourceNotFound(new ResourceNotFoundException("Campaign", "id", 999L));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void accessDeniedException_shouldMapTo403Forbidden() {
        ResponseEntity<Map<String, Object>> response =
                handler.handleAccessDenied(new AccessDeniedException("Non autorisé"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(response.getBody()).containsEntry("message", "Non autorisé");
    }

    @Test
    void illegalStateException_shouldMapTo409Conflict() {
        ResponseEntity<Map<String, Object>> response =
                handler.handleIllegalState(new IllegalStateException("Transition d'état invalide"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void illegalArgumentException_shouldMapTo400BadRequest() {
        ResponseEntity<Map<String, Object>> response =
                handler.handleIllegalArgument(new IllegalArgumentException("Paramètre invalide"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void genericRuntimeException_shouldMapTo500AndNotLeakNullMessage() {
        ResponseEntity<Map<String, Object>> response =
                handler.handleRuntimeException(new RuntimeException());

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        // Un message d'erreur générique est renvoyé même si l'exception n'a pas de message,
        // pour éviter d'exposer "null" côté client.
        assertThat(response.getBody()).containsEntry("message", "Une erreur inattendue s'est produite");
    }

    @Test
    void dataIntegrityViolation_onKnownUniqueConstraint_shouldReturnFriendlyMessage() {
        DataIntegrityViolationException ex = mock(DataIntegrityViolationException.class);
        Throwable rootCause = new RuntimeException(
                "duplicate key value violates unique constraint \"activity_data_campaign_id_flux_id_key\"");
        when(ex.getRootCause()).thenReturn(rootCause);

        ResponseEntity<Map<String, Object>> response = handler.handleDataIntegrityViolation(ex);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody()).containsEntry("message",
                "Une donnée d'activité existe déjà pour cette campagne et ce flux. Veuillez modifier l'entrée existante.");
    }

    @Test
    void validationErrors_shouldListEachInvalidField() {
        MethodArgumentNotValidException ex = mock(MethodArgumentNotValidException.class);
        org.springframework.validation.BindingResult bindingResult =
                mock(org.springframework.validation.BindingResult.class);
        when(ex.getBindingResult()).thenReturn(bindingResult);
        when(bindingResult.getFieldErrors()).thenReturn(java.util.List.of(
                new org.springframework.validation.FieldError("dto", "email", "Format d'e-mail invalide")
        ));

        ResponseEntity<Map<String, Object>> response = handler.handleValidationErrors(ex);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        @SuppressWarnings("unchecked")
        Map<String, String> fieldErrors = (Map<String, String>) response.getBody().get("errors");
        assertThat(fieldErrors).containsEntry("email", "Format d'e-mail invalide");
    }
}
