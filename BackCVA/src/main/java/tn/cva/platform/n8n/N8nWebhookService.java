package tn.cva.platform.n8n;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

/**
 * Notifie n8n des evenements metier (soumission/validation, publication de campagne)
 * via des webhooks HTTP. Toujours non-bloquant : une erreur ou indisponibilite de n8n
 * ne doit jamais empecher le flux metier principal.
 */
@Service
public class N8nWebhookService {

    private static final Logger log = LoggerFactory.getLogger(N8nWebhookService.class);

    private final RestTemplate restTemplate;
    private final N8nProperties props;
    private final N8nWebhookRepository logRepo;
    private final ObjectMapper objectMapper;

    public N8nWebhookService(
            @Qualifier("n8nRestTemplate") RestTemplate restTemplate,
            N8nProperties props,
            N8nWebhookRepository logRepo,
            ObjectMapper objectMapper
    ) {
        this.restTemplate = restTemplate;
        this.props = props;
        this.logRepo = logRepo;
        this.objectMapper = objectMapper;
    }

    @Async
    public void notifierValidation(Map<String, Object> payload, String declencheurEmail) {
        if (!props.isEnabled()) return;
        envoyerWebhook("VALIDATION_ESCALADE", "ACTIVITY_DATA",
                extraireId(payload, "activityDataId"),
                props.getValidationWebhookUrl(), payload, declencheurEmail);
    }

    @Async
    public void notifierRapportPdf(Map<String, Object> payload, String declencheurEmail) {
        if (!props.isEnabled()) return;
        envoyerWebhook("RAPPORT_PDF", "CAMPAIGN",
                extraireId(payload, "campaignId"),
                props.getRapportWebhookUrl(), payload, declencheurEmail);
    }

    private void envoyerWebhook(String workflowType, String entityType, Long entityId,
                                 String url, Map<String, Object> payload, String declencheur) {
        N8nWorkflowLog entry = new N8nWorkflowLog();
        entry.setWorkflowType(workflowType);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId != null ? entityId : 0L);
        entry.setTriggeredBy(declencheur);

        try {
            entry.setPayloadSent(objectMapper.writeValueAsString(payload));

            ResponseEntity<String> response = restTemplate.postForEntity(url, payload, String.class);

            entry.setHttpStatus(response.getStatusCode().value());
            entry.setResponseBody(response.getBody());
            log.info("[n8n] {} -> HTTP {}", workflowType, response.getStatusCode());
        } catch (Exception e) {
            entry.setHttpStatus(0);
            entry.setResponseBody("ERREUR: " + e.getMessage());
            log.warn("[n8n] {} indisponible ou erreur : {}", workflowType, e.getMessage());
        } finally {
            try {
                logRepo.save(entry);
            } catch (Exception ex) {
                log.warn("[n8n] Impossible de sauvegarder le log : {}", ex.getMessage());
            }
        }
    }

    private Long extraireId(Map<String, Object> payload, String key) {
        Object val = payload.get(key);
        if (val instanceof Number number) return number.longValue();
        return null;
    }
}
