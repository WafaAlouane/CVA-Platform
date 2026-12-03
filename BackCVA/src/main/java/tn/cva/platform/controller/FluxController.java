package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.FluxDto;
import tn.cva.platform.service.FluxService;

import java.util.List;

@RestController
@RequestMapping("/api/flux")
@RequiredArgsConstructor
public class FluxController {

    private final FluxService fluxService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<List<FluxDto>> findAll() {
        return ResponseEntity.ok(fluxService.findAll());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<FluxDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(fluxService.findById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<FluxDto> create(@Valid @RequestBody FluxDto dto) {
        FluxDto created = fluxService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<FluxDto> update(@PathVariable Long id, @Valid @RequestBody FluxDto dto) {
        FluxDto updated = fluxService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        fluxService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
