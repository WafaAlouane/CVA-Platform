package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<IpccSectorDto>> findAll() {
        List<IpccSectorDto> sectors = ipccSectorService.findAll();
        return ResponseEntity.ok(sectors);
    }

    @GetMapping("/active")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<IpccSectorDto>> findActive() {
        List<IpccSectorDto> sectors = ipccSectorService.findActive();
        return ResponseEntity.ok(sectors);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<IpccSectorDto> findById(@PathVariable Long id) {
        IpccSectorDto sector = ipccSectorService.findById(id);
        return ResponseEntity.ok(sector);
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<IpccSectorDto> create(@Valid @RequestBody IpccSectorDto dto) {
        IpccSectorDto created = ipccSectorService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<IpccSectorDto> update(
            @PathVariable Long id,
            @Valid @RequestBody IpccSectorDto dto
    ) {
        IpccSectorDto updated = ipccSectorService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        ipccSectorService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
