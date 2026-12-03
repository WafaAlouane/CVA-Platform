package tn.cva.platform.coherence;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import tn.cva.platform.coherence.dto.CoherenceCheckResponseDto;

import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/**
 * CoherenceClient a une règle simple mais critique : ai-service est un
 * service tiers non fiable (peut être down, lent, en erreur) et ne doit
 * JAMAIS faire planter l'écran de validation PFS/PFN qui l'appelle.
 * On vérifie donc explicitement qu'aucune RestClientException ne fuit hors
 * du client.
 */
@ExtendWith(MockitoExtension.class)
class CoherenceClientTest {

    @Mock
    private RestTemplate restTemplate;

    private CoherenceClient coherenceClient;

    @BeforeEach
    void setUp() {
        coherenceClient = new CoherenceClient(restTemplate, "http://localhost:8001");
    }

    @Test
    void checkCoherence_whenAiServiceRespondsOk_shouldReturnPopulatedOptional() {
        CoherenceCheckResponseDto response = new CoherenceCheckResponseDto();
        response.setActivityDataId(42L);

        when(restTemplate.postForObject(anyString(), any(Map.class), any(Class.class)))
                .thenReturn(response);

        Optional<CoherenceCheckResponseDto> result = coherenceClient.checkCoherence(42L);

        assertThat(result).isPresent();
        assertThat(result.get().getActivityDataId()).isEqualTo(42L);
    }

    @Test
    void checkCoherence_whenAiServiceUnreachable_shouldReturnEmptyOptionalNotThrow() {
        when(restTemplate.postForObject(anyString(), any(Map.class), any(Class.class)))
                .thenThrow(new RestClientException("Connection refused"));

        Optional<CoherenceCheckResponseDto> result = coherenceClient.checkCoherence(42L);

        assertThat(result).isEmpty();
    }

    @Test
    void checkCoherence_whenAiServiceReturnsNull_shouldReturnEmptyOptional() {
        when(restTemplate.postForObject(anyString(), any(Map.class), any(Class.class)))
                .thenReturn(null);

        Optional<CoherenceCheckResponseDto> result = coherenceClient.checkCoherence(42L);

        assertThat(result).isEmpty();
    }
}
