package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.IpccSectorDto;
import tn.cva.platform.service.IpccSectorService;

import java.util.List;

/**
 * REST Controller for IPCC/GIEC Sectors.
 * 
 * IPCC sectors define the regulatory inventory structure for UNFCCC/BTR compliance.
 * There are 5 official sectors: Energy, IPPU, Agriculture, LULUCF, Waste.
 * 
 * These sectors are used to classify Flux entities, NOT for L2 ventilation.
 * For L2 ventilation, see ActivitySectorController.
 */
@RestController
@RequestMapping("/api/ipcc-sectors")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class IpccSectorController {

    private final IpccSectorService ipccSectorService;

    /**
     * Get all IPCC sectors.
     */
    @GetMapping
    public ResponseEntity<List<IpccSectorDto>> findAll() {
        List<IpccSectorDto> sectors = ipccSectorService.findAll();
        return ResponseEntity.ok(sectors);
    }

    /**
     * Get only active IPCC sectors (for dropdowns).
     */
    @GetMapping("/active")
    public ResponseEntity<List<IpccSectorDto>> findActive() {
        List<IpccSectorDto> sectors = ipccSectorService.findActive();
        return ResponseEntity.ok(sectors);
    }

    /**
     * Get a specific IPCC sector by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<IpccSectorDto> findById(@PathVariable Long id) {
        IpccSectorDto sector = ipccSectorService.findById(id);
        return ResponseEntity.ok(sector);
    }

    /**
     * Create a new IPCC sector.
     * Admin only.
     */
    @PostMapping
    public ResponseEntity<IpccSectorDto> create(@Valid @RequestBody IpccSectorDto dto) {
        IpccSectorDto created = ipccSectorService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Update an existing IPCC sector.
     * Admin only.
     */
    @PutMapping("/{id}")
    public ResponseEntity<IpccSectorDto> update(
            @PathVariable Long id,
            @Valid @RequestBody IpccSectorDto dto
    ) {
        IpccSectorDto updated = ipccSectorService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    /**
     * Delete an IPCC sector.
     * Admin only.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        ipccSectorService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
