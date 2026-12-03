package tn.cva.platform.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.domain.enums.TerritoryType;
import tn.cva.platform.dto.territory.TerritoryDto;
import tn.cva.platform.service.TerritoryService;
import tn.cva.platform.repository.UserRepository;

import java.util.List;

/**
 * REST Controller for Territory operations.
 *
 * IMPORTANT: Territories are READ-ONLY.
 * They are seeded automatically from official CSV data (regions.csv, communes.csv).
 * Manual creation/update/deletion is NOT allowed for regular users.
 *
 * All territory queries are filtered based on user's assigned country.
 */
@RestController
@RequestMapping("/api/territories")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class TerritoryController {

    private final TerritoryService territoryService;
    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TerritoryDto>> findAll(
            @RequestParam(required = false) TerritoryType type,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        log.debug("Territory findAll called — user: {}, type: {}",
                userDetails != null ? userDetails.getUsername() : "anonymous", type);

        List<TerritoryDto> territories = type == null
                ? territoryService.findAll()
                : territoryService.findByType(type);

        log.debug("Returning {} territories", territories.size());
        return ResponseEntity.ok(territories);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<TerritoryDto> findById(@PathVariable Long id) {
        TerritoryDto territory = territoryService.findById(id);
        return ResponseEntity.ok(territory);
    }

    @GetMapping("/code/{code}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<TerritoryDto> findByCode(@PathVariable String code) {
        TerritoryDto territory = territoryService.findByCode(code);
        return ResponseEntity.ok(territory);
    }

    @GetMapping("/countries")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TerritoryDto>> findAllCountries() {
        return ResponseEntity.ok(territoryService.findAllCountries());
    }

    @GetMapping("/countries/{countryId}/regions")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TerritoryDto>> findRegionsByCountry(@PathVariable Long countryId) {
        return ResponseEntity.ok(territoryService.findRegionsByCountry(countryId));
    }

    @GetMapping("/regions/{regionId}/communes")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TerritoryDto>> findCommunesByRegion(@PathVariable Long regionId) {
        return ResponseEntity.ok(territoryService.findCommunesByRegion(regionId));
    }

    @GetMapping("/{parentId}/children")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TerritoryDto>> findChildren(@PathVariable Long parentId) {
        return ResponseEntity.ok(territoryService.findChildren(parentId));
    }

    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TerritoryDto>> search(
            @RequestParam String q,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (userDetails != null) {
            Long userId = getUserId(userDetails);
            if (userId != null) {
                return ResponseEntity.ok(territoryService.searchForUser(q, userId));
            }
        }
        return ResponseEntity.ok(territoryService.search(q));
    }

    @GetMapping("/ventilation")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TerritoryDto>> getTerritoriesForVentilation(
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (userDetails == null) {
            return ResponseEntity.badRequest().build();
        }
        Long userId = getUserId(userDetails);
        if (userId == null) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(territoryService.getTerritoriesForVentilation(userId));
    }

    @GetMapping("/{territoryId}/validate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Boolean> validateTerritoryForUser(
            @PathVariable Long territoryId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        if (userDetails == null) {
            return ResponseEntity.ok(false);
        }
        Long userId = getUserId(userDetails);
        if (userId == null) {
            return ResponseEntity.ok(false);
        }
        return ResponseEntity.ok(territoryService.validateTerritoryBelongsToUserCountry(territoryId, userId));
    }

    private Long getUserId(UserDetails userDetails) {
        return userRepository.findByEmail(userDetails.getUsername())
                .map(user -> user.getId())
                .orElse(null);
    }

    // ======================================================================
    // NOTE: POST, PUT, DELETE endpoints have been REMOVED.
    // Territories are seeded from CSV data, not created manually.
    // ======================================================================
}
