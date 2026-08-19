package tn.cva.platform.coherence;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Expose le controle de coherence (ai-service) pour l'ecran de validation
 * PFS/PFN. Appel separe, declenche par le frontend a l'affichage de l'ecran
 * - n'intervient jamais dans le workflow validate()/reject() existant.
 */
@RestController
@RequestMapping("/api/activity-data")
@RequiredArgsConstructor
public class CoherenceController {

    private final CoherenceClient coherenceClient;

    @GetMapping("/{id}/coherence")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<Object> getCoherence(@PathVariable Long id) {
        return coherenceClient.checkCoherence(id)
                .<ResponseEntity<Object>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(unavailable(id)));
    }

    private Map<String, Object> unavailable(Long id) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("activity_data_id", id);
        body.put("unavailable", true);
        body.put("message", "Service d'analyse de coherence indisponible.");
        return body;
    }
}
