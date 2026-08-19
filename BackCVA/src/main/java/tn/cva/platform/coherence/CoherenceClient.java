package tn.cva.platform.coherence;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import tn.cva.platform.coherence.dto.CoherenceCheckResponseDto;

import java.util.Collections;
import java.util.Map;
import java.util.Optional;

/**
 * Client HTTP vers ai-service (POST /coherence/check). Ne propage jamais
 * d'exception : si ai-service est indisponible, lent, ou renvoie une erreur,
 * retourne Optional.empty() plutot que de faire echouer l'appelant.
 */
@Slf4j
@Component
public class CoherenceClient {

    private final RestTemplate restTemplate;
    private final String baseUrl;

    public CoherenceClient(RestTemplate restTemplate,
                            @Value("${ai.service.base-url}") String baseUrl) {
        this.restTemplate = restTemplate;
        this.baseUrl = baseUrl;
    }

    public Optional<CoherenceCheckResponseDto> checkCoherence(Long activityDataId) {
        try {
            Map<String, Object> body = Collections.singletonMap("activity_data_id", activityDataId);
            CoherenceCheckResponseDto response = restTemplate.postForObject(
                    baseUrl + "/coherence/check", body, CoherenceCheckResponseDto.class);
            return Optional.ofNullable(response);
        } catch (RestClientException | IllegalStateException ex) {
            log.warn("ai-service indisponible ou en erreur pour activity_data_id={} : {}",
                    activityDataId, ex.getMessage());
            return Optional.empty();
        }
    }
}
