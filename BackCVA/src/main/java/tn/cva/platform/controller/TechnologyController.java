package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.TechnologyDto;
import tn.cva.platform.service.TechnologyService;

import java.util.List;

/**
 * REST controller for Technology entities.
 * Technologies are associated with ActivitySectors for L3 ventilation.
 */
@RestController
@RequestMapping("/api/technologies")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class TechnologyController {

    private final TechnologyService technologyService;

    @GetMapping
    public ResponseEntity<List<TechnologyDto>> findAll(
            @RequestParam(required = false) Long activitySectorId,
            @RequestParam(required = false) Long sectorId  // Legacy support
    ) {
        // Support both new (activitySectorId) and old (sectorId) parameter names
        Long effectiveSectorId = activitySectorId != null ? activitySectorId : sectorId;
        List<TechnologyDto> technologies = effectiveSectorId == null 
                ? technologyService.findAll() 
                : technologyService.findByActivitySectorId(effectiveSectorId);
        return ResponseEntity.ok(technologies);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TechnologyDto> findById(@PathVariable Long id) {
        TechnologyDto technology = technologyService.findById(id);
        return ResponseEntity.ok(technology);
    }

    @PostMapping
    public ResponseEntity<TechnologyDto> create(@Valid @RequestBody TechnologyDto dto) {
        TechnologyDto created = technologyService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TechnologyDto> update(
            @PathVariable Long id,
            @Valid @RequestBody TechnologyDto dto
    ) {
        TechnologyDto updated = technologyService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        technologyService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
