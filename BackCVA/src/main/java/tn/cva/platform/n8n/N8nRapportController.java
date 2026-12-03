package tn.cva.platform.n8n;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.Campaign;
import tn.cva.platform.domain.IpccSector;
import tn.cva.platform.domain.enums.UserRole;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.CampaignRepository;
import tn.cva.platform.repository.UserRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Fournit a n8n les donnees agregees d'une campagne pour la generation du
 * rapport PDF (workflow "CVA - Rapport PDF Auto").
 */
@RestController
@RequestMapping("/api/campaigns")
public class N8nRapportController {

    private final CampaignRepository campaignRepository;
    private final ActivityDataRepository activityDataRepository;
    private final UserRepository userRepository;

    public N8nRapportController(CampaignRepository campaignRepository,
                                 ActivityDataRepository activityDataRepository,
                                 UserRepository userRepository) {
        this.campaignRepository = campaignRepository;
        this.activityDataRepository = activityDataRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/{id}/rapport-data")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<Map<String, Object>> getRapportData(@PathVariable Long id) {
        Campaign campaign = campaignRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign", "id", id));

        List<ActivityData> data = activityDataRepository.findByCampaignId(id);

        BigDecimal total = data.stream()
                .map(ActivityData::getValueL0)
                .filter(v -> v != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> parSecteur = new LinkedHashMap<>();
        for (ActivityData ad : data) {
            if (ad.getValueL0() == null) continue;
            IpccSector sector = ad.getFlux() != null ? ad.getFlux().getIpccSector() : null;
            String nom = sector != null ? sector.getName() : "Non classe";
            parSecteur.merge(nom, ad.getValueL0(), BigDecimal::add);
        }

        List<Map<String, Object>> detailSecteurs = parSecteur.entrySet().stream()
                .map(e -> {
                    BigDecimal part = total.compareTo(BigDecimal.ZERO) > 0
                            ? e.getValue().divide(total, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100))
                            : BigDecimal.ZERO;
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("nom", e.getKey());
                    row.put("emissions", e.getValue());
                    row.put("part", part);
                    return row;
                })
                .toList();

        List<String> destinataires = userRepository.findByRoleIn(List.of(UserRole.PFN, UserRole.SUPERADMIN))
                .stream()
                .map(u -> u.getEmail())
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("campaignId", campaign.getId());
        result.put("campaignNom", campaign.getName());
        result.put("secteurNom", parSecteur.size() == 1 ? parSecteur.keySet().iterator().next() : "Tous secteurs");
        result.put("totalEmissions", total);
        result.put("annee", campaign.getYear());
        result.put("statut", campaign.getStatus());
        result.put("detailSecteurs", detailSecteurs);
        result.put("destinataires", destinataires);

        return ResponseEntity.ok(result);
    }
}
