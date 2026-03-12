package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.ActivitySectorDto;
import tn.cva.platform.service.ActivitySectorService;

import java.util.List;

/**
 * REST Controller for Activity Sectors.
 * 
 * Activity sectors represent economic/usage categories for L2 ventilation:
 * Industry, Transport, Buildings, Agriculture, Waste.
 * 
 * These sectors are used in VentilationLine (dimension=SECTOR), NOT for Flux classification.
 * For Flux classification, see IpccSectorController.
 */
@RestController
@RequestMapping("/api/activity-sectors")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class ActivitySectorController {

    private final ActivitySectorService activitySectorService;

    /**
     * Get all activity sectors.
     */
    @GetMapping
    public ResponseEntity<List<ActivitySectorDto>> findAll() {
        List<ActivitySectorDto> sectors = activitySectorService.findAll();
        return ResponseEntity.ok(sectors);
    }

    /**
     * Get only active activity sectors (for dropdowns).
     */
    @GetMapping("/active")
    public ResponseEntity<List<ActivitySectorDto>> findActive() {
        List<ActivitySectorDto> sectors = activitySectorService.findActive();
        return ResponseEntity.ok(sectors);
    }

    /**
     * Get a specific activity sector by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ActivitySectorDto> findById(@PathVariable Long id) {
        ActivitySectorDto sector = activitySectorService.findById(id);
        return ResponseEntity.ok(sector);
    }

    /**
     * Create a new activity sector.
     * Admin only.
     */
    @PostMapping
    public ResponseEntity<ActivitySectorDto> create(@Valid @RequestBody ActivitySectorDto dto) {
        ActivitySectorDto created = activitySectorService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Update an existing activity sector.
     * Admin only.
     */
    @PutMapping("/{id}")
    public ResponseEntity<ActivitySectorDto> update(
            @PathVariable Long id,
            @Valid @RequestBody ActivitySectorDto dto
    ) {
        ActivitySectorDto updated = activitySectorService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    /**
     * Delete an activity sector.
     * Admin only.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        activitySectorService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
