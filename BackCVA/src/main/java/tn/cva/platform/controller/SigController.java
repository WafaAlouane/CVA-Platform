package tn.cva.platform.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tn.cva.platform.dto.sig.SigTerritoryDto;
import tn.cva.platform.service.SigService;

import java.util.List;

/**
 * Module SIG : carte choroplethe des territoires.
 * Le filtrage RBAC se fait entierement dans SigService (reutilise ActivityDataService),
 * pas au niveau de l'endpoint - ouvert a tout role authentifie.
 */
@RestController
@RequestMapping("/api/sig")
@RequiredArgsConstructor
public class SigController {

    private final SigService sigService;

    @GetMapping("/territories")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<List<SigTerritoryDto>> getTerritoriesWithAggregatedData(Authentication authentication) {
        return ResponseEntity.ok(sigService.getTerritoriesWithAggregatedData(authentication.getName()));
    }
}
