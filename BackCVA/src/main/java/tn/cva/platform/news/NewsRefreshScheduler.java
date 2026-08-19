package tn.cva.platform.news;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Declenche periodiquement la collecte de news cote ai-service (POST
 * /news/refresh). NewsClient.refresh() n'expose jamais d'exception : si
 * ai-service est indisponible (y compris au demarrage de l'application),
 * ce cycle se contente de logger un avertissement et de reessayer au
 * prochain declenchement, sans jamais faire echouer le boot de BackCVA.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NewsRefreshScheduler {

    private final NewsClient newsClient;

    @Scheduled(fixedRateString = "${news.refresh.fixed-rate-ms:21600000}")
    public void refreshNews() {
        log.info("Declenchement du cycle de rafraichissement news (ai-service)");
        newsClient.refresh();
    }
}
