package tn.cva.platform.n8n;

import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

/**
 * RestTemplate dedie aux appels vers n8n. Separe du bean @Primary de
 * RestTemplateConfig (timeout 3s) pour ne jamais impacter les appels
 * HTTP internes existants.
 */
@Configuration
public class N8nRestTemplateConfig {

    @Bean("n8nRestTemplate")
    public RestTemplate n8nRestTemplate(RestTemplateBuilder builder) {
        return builder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(5))
                .build();
    }
}
