package tn.cva.platform.resilience;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.cva.platform.resilience.dto.ResilienceScenarioRequestDto;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Expose la prevision de resilience climatique (ai-service, module LSTM
 * multi-taches ND-GAIN) pour la fiche pays. Appel separe, ne bloque jamais
 * le reste du dashboard si ai-service est indisponible ou si le pays n'a
 * pas assez de donnees historiques.
 */
@RestController
@RequestMapping("/api/country")
@RequiredArgsConstructor
public class ResilienceController {

    private final ResilienceClient resilienceClient;

    @GetMapping("/{isoCode}/resilience-forecast")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<Object> getResilienceForecast(@PathVariable String isoCode) {
        return resilienceClient.getResilienceForecast(isoCode)
                .<ResponseEntity<Object>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(unavailable(isoCode)));
    }

    @GetMapping("/{isoCode}/resilience-regional-comparison")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<Object> getRegionalComparison(@PathVariable String isoCode) {
        return resilienceClient.getRegionalComparison(isoCode)
                .<ResponseEntity<Object>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(unavailable(isoCode)));
    }

    @PostMapping("/{isoCode}/resilience-scenario")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<Object> postScenario(@PathVariable String isoCode,
                                                @RequestBody ResilienceScenarioRequestDto overrides) {
        return resilienceClient.postScenario(isoCode, overrides)
                .<ResponseEntity<Object>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(unavailable(isoCode)));
    }

    @GetMapping("/{isoCode}/resilience-latest-real-values")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<Object> getLatestRealValues(@PathVariable String isoCode) {
        return resilienceClient.getLatestRealValues(isoCode)
                .<ResponseEntity<Object>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(unavailable(isoCode)));
    }

    private Map<String, Object> unavailable(String isoCode) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("iso3", isoCode);
        body.put("unavailable", true);
        body.put("message", "Service de prevision de resilience indisponible.");
        return body;
    }
}
