package tn.cva.platform.news;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.cva.platform.news.dto.NewsItemDto;

import java.util.List;

/**
 * Expose les news carbone (ai-service) au dashboard et a la page complete
 * /pages/news-carbone. Contenu d'information generale, accessible a tout
 * utilisateur authentifie (pas de restriction de role comme pour
 * /api/activity-data/{id}/coherence). Proxy simple vers NewsClient, qui
 * retourne toujours une liste (vide si ai-service est indisponible) plutot
 * que de propager une erreur.
 */
@RestController
@RequestMapping("/api/news")
@RequiredArgsConstructor
public class NewsController {

    private final NewsClient newsClient;

    @GetMapping("/latest")
    public ResponseEntity<List<NewsItemDto>> getLatest(@RequestParam(defaultValue = "30") int limit) {
        return ResponseEntity.ok(newsClient.getLatest(limit));
    }
}
