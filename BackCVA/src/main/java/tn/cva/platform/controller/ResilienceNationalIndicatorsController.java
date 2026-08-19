package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.ResilienceNationalIndicatorsDto;
import tn.cva.platform.service.ResilienceNationalIndicatorsService;

import java.util.List;

/**
 * Manual data-entry endpoint for national resilience indicators (Tunisia),
 * used to complement the historical ND-GAIN dataset with real, PFN-submitted
 * figures. Write access restricted to PFN/SUPERADMIN, matching the pattern
 * used for other write-sensitive endpoints (see ActivityDataController's
 * DELETE mapping).
 */
@RestController
@RequestMapping("/api/resilience/national-indicators")
@RequiredArgsConstructor
public class ResilienceNationalIndicatorsController {

    private final ResilienceNationalIndicatorsService service;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<List<ResilienceNationalIndicatorsDto>> findAll() {
        return ResponseEntity.ok(service.findAll());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<ResilienceNationalIndicatorsDto> submit(
            @Valid @RequestBody ResilienceNationalIndicatorsDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(service.submit(dto, authentication.getName()));
    }
}
