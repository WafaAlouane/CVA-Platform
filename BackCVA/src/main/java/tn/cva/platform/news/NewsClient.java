package tn.cva.platform.news;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import tn.cva.platform.news.dto.NewsItemDto;
import tn.cva.platform.news.dto.NewsListResponseDto;

import java.util.Collections;
import java.util.List;

/**
 * Client HTTP vers ai-service (GET /news/latest, POST /news/refresh). Ne
 * propage jamais d'exception : si ai-service est indisponible, lent, ou
 * renvoie une erreur, retourne une liste vide (lecture) ou ne fait rien
 * (rafraichissement) plutot que de faire echouer l'appelant.
 *
 * <p>GET /news/latest (simple lecture en base cote ai-service) utilise le
 * RestTemplate rapide partage (timeout 3s, meme que CoherenceClient). POST
 * /news/refresh declenche une collecte RSS multi-sources qui peut prendre
 * plusieurs dizaines de secondes : il utilise donc un RestTemplate dedie
 * avec un timeout de lecture beaucoup plus long (voir RestTemplateConfig).</p>
 */
@Slf4j
@Component
public class NewsClient {

    private final RestTemplate restTemplate;
    private final RestTemplate newsRefreshRestTemplate;
    private final String baseUrl;

    public NewsClient(RestTemplate restTemplate,
                       @Qualifier("newsRefreshRestTemplate") RestTemplate newsRefreshRestTemplate,
                       @Value("${ai.service.base-url}") String baseUrl) {
        this.restTemplate = restTemplate;
        this.newsRefreshRestTemplate = newsRefreshRestTemplate;
        this.baseUrl = baseUrl;
    }

    public List<NewsItemDto> getLatest(int limit) {
        try {
            NewsListResponseDto response = restTemplate.getForObject(
                    baseUrl + "/news/latest?limit={limit}", NewsListResponseDto.class, limit);
            if (response == null || response.getItems() == null) {
                return Collections.emptyList();
            }
            return response.getItems();
        } catch (RestClientException | IllegalStateException ex) {
            log.warn("ai-service indisponible pour GET /news/latest : {}", ex.getMessage());
            return Collections.emptyList();
        }
    }

    public void refresh() {
        try {
            newsRefreshRestTemplate.postForObject(baseUrl + "/news/refresh", null, Object.class);
        } catch (RestClientException | IllegalStateException ex) {
            log.warn("ai-service indisponible pour POST /news/refresh : {}", ex.getMessage());
        }
    }
}
