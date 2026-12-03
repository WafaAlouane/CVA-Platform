package tn.cva.platform.config;

import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

/**
 * RestTemplate partage pour les appels HTTP sortants vers des services internes
 * (ex: ai-service). Timeouts courts pour ne jamais bloquer une requete si le
 * service appele est indisponible.
 */
@Configuration
public class RestTemplateConfig {

    @Bean
    @Primary
    public RestTemplate restTemplate(RestTemplateBuilder builder) {
        return builder
                .setConnectTimeout(Duration.ofMillis(3000))
                .setReadTimeout(Duration.ofMillis(3000))
                .build();
    }

    /**
     * RestTemplate dedie aux operations longues cote ai-service (ex: POST
     * /news/refresh, qui contacte plusieurs sources RSS externes et peut
     * prendre plusieurs dizaines de secondes). Isole du RestTemplate rapide
     * ci-dessus pour ne jamais impacter les appels courts (ex:
     * /coherence/check, GET /news/latest).
     */
    @Bean
    public RestTemplate newsRefreshRestTemplate(RestTemplateBuilder builder) {
        return builder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(60))
                .build();
    }
}
