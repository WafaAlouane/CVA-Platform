package tn.cva.platform.resilience;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import tn.cva.platform.resilience.dto.ResilienceForecastResponseDto;
import tn.cva.platform.resilience.dto.ResilienceLatestRealValuesResponseDto;
import tn.cva.platform.resilience.dto.ResilienceRegionalComparisonResponseDto;
import tn.cva.platform.resilience.dto.ResilienceScenarioRequestDto;
import tn.cva.platform.resilience.dto.ResilienceScenarioResponseDto;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Client HTTP vers ai-service (GET /resilience/{iso3}/forecast). Ne propage
 * jamais d'exception : si ai-service est indisponible, lent, ou renvoie une
 * erreur, retourne Optional.empty() plutot que de faire echouer l'appelant.
 */
@Slf4j
@Component
public class ResilienceClient {

    private final RestTemplate restTemplate;
    private final String baseUrl;

    public ResilienceClient(RestTemplate restTemplate,
                             @Value("${ai.service.base-url}") String baseUrl) {
        this.restTemplate = restTemplate;
        this.baseUrl = baseUrl;
    }

    public Optional<ResilienceForecastResponseDto> getResilienceForecast(String iso3) {
        try {
            ResilienceForecastResponseDto response = restTemplate.getForObject(
                    baseUrl + "/resilience/{iso3}/forecast", ResilienceForecastResponseDto.class, iso3);
            return Optional.ofNullable(response);
        } catch (RestClientException | IllegalStateException ex) {
            log.warn("ai-service indisponible ou en erreur pour iso3={} : {}", iso3, ex.getMessage());
            return Optional.empty();
        }
    }

    public Optional<ResilienceRegionalComparisonResponseDto> getRegionalComparison(String iso3) {
        try {
            ResilienceRegionalComparisonResponseDto response = restTemplate.getForObject(
                    baseUrl + "/resilience/{iso3}/regional-comparison",
                    ResilienceRegionalComparisonResponseDto.class, iso3);
            return Optional.ofNullable(response);
        } catch (RestClientException | IllegalStateException ex) {
            log.warn("ai-service indisponible ou en erreur (regional-comparison) pour iso3={} : {}", iso3, ex.getMessage());
            return Optional.empty();
        }
    }

    public Optional<ResilienceScenarioResponseDto> postScenario(String iso3, ResilienceScenarioRequestDto overrides) {
        try {
            ResilienceScenarioResponseDto response = restTemplate.postForObject(
                    baseUrl + "/resilience/{iso3}/scenario", toSnakeCaseBody(overrides),
                    ResilienceScenarioResponseDto.class, iso3);
            return Optional.ofNullable(response);
        } catch (RestClientException | IllegalStateException ex) {
            log.warn("ai-service indisponible ou en erreur (scenario) pour iso3={} : {}", iso3, ex.getMessage());
            return Optional.empty();
        }
    }

    /**
     * ai-service's ScenarioOverrides pydantic model expects snake_case keys;
     * ResilienceScenarioRequestDto is camelCase (Angular/Java convention).
     * Only non-null fields are included, matching ai-service's "unset field
     * keeps the true historical value" contract.
     */
    private Map<String, Object> toSnakeCaseBody(ResilienceScenarioRequestDto overrides) {
        Map<String, Object> body = new LinkedHashMap<>();
        putIfPresent(body, "water_score", overrides.getWaterScore());
        putIfPresent(body, "food_score", overrides.getFoodScore());
        putIfPresent(body, "health_score", overrides.getHealthScore());
        putIfPresent(body, "ecosystems_score", overrides.getEcosystemsScore());
        putIfPresent(body, "habitat_score", overrides.getHabitatScore());
        putIfPresent(body, "infrastructure_score", overrides.getInfrastructureScore());
        putIfPresent(body, "gain_score", overrides.getGainScore());
        putIfPresent(body, "readiness_score", overrides.getReadinessScore());
        return body;
    }

    private void putIfPresent(Map<String, Object> body, String key, Double value) {
        if (value != null) {
            body.put(key, value);
        }
    }

    public Optional<ResilienceLatestRealValuesResponseDto> getLatestRealValues(String iso3) {
        try {
            ResilienceLatestRealValuesResponseDto response = restTemplate.getForObject(
                    baseUrl + "/resilience/{iso3}/latest-real-values",
                    ResilienceLatestRealValuesResponseDto.class, iso3);
            return Optional.ofNullable(response);
        } catch (RestClientException | IllegalStateException ex) {
            log.warn("ai-service indisponible ou en erreur (latest-real-values) pour iso3={} : {}", iso3, ex.getMessage());
            return Optional.empty();
        }
    }
}
