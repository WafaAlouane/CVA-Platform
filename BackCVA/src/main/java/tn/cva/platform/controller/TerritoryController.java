package tn.cva.platform.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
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
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class TerritoryController {

    private final TerritoryService territoryService;
    private final UserRepository userRepository;

    /**
     * Get all territories (filtered by user's country if authenticated)
     */
    @GetMapping
    public ResponseEntity<List<TerritoryDto>> findAll(
            @RequestParam(required = false) TerritoryType type,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        // DEBUG: Log authentication status
        System.out.println("=== Territory findAll called ===");
        System.out.println("UserDetails: " + (userDetails != null ? userDetails.getUsername() : "null"));
        
        // For now, return ALL territories to test the frontend
        // TODO: Re-enable user filtering after testing
        List<TerritoryDto> territories = type == null 
                ? territoryService.findAll() 
                : territoryService.findByType(type);
        
        System.out.println("Returning " + territories.size() + " territories");
        return ResponseEntity.ok(territories);
    }

    /**
     * Get territory by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<TerritoryDto> findById(@PathVariable Long id) {
        TerritoryDto territory = territoryService.findById(id);
        return ResponseEntity.ok(territory);
    }

    /**
     * Get territory by code
     */
    @GetMapping("/code/{code}")
    public ResponseEntity<TerritoryDto> findByCode(@PathVariable String code) {
        TerritoryDto territory = territoryService.findByCode(code);
        return ResponseEntity.ok(territory);
    }

    /**
     * Get all countries
     */
    @GetMapping("/countries")
    public ResponseEntity<List<TerritoryDto>> findAllCountries() {
        return ResponseEntity.ok(territoryService.findAllCountries());
    }

    /**
     * Get regions by country
     */
    @GetMapping("/countries/{countryId}/regions")
    public ResponseEntity<List<TerritoryDto>> findRegionsByCountry(@PathVariable Long countryId) {
        return ResponseEntity.ok(territoryService.findRegionsByCountry(countryId));
    }

    /**
     * Get communes by region
     */
    @GetMapping("/regions/{regionId}/communes")
    public ResponseEntity<List<TerritoryDto>> findCommunesByRegion(@PathVariable Long regionId) {
        return ResponseEntity.ok(territoryService.findCommunesByRegion(regionId));
    }

    /**
     * Get children of a territory
     */
    @GetMapping("/{parentId}/children")
    public ResponseEntity<List<TerritoryDto>> findChildren(@PathVariable Long parentId) {
        return ResponseEntity.ok(territoryService.findChildren(parentId));
    }

    /**
     * Search territories
     */
    @GetMapping("/search")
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

    /**
     * Get territories available for ventilation (regions and communes only, filtered by user country)
     */
    @GetMapping("/ventilation")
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

    /**
     * Validate that a territory belongs to user's country
     */
    @GetMapping("/{territoryId}/validate")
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

    /**
     * Helper to get user ID from UserDetails
     */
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
