package tn.cva.platform.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.dto.AuditLogDto;
import tn.cva.platform.service.AuditLogService;

import java.util.List;

@RestController
@RequestMapping("/api/audit-logs")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class AuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<Page<AuditLogDto>> findAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) String action) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(auditLogService.findAll(entityType, action, pageable));
    }

    @GetMapping("/entity/{entityType}/{entityId}")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN', 'PFS')")
    public ResponseEntity<List<AuditLogDto>> findByEntity(
            @PathVariable String entityType,
            @PathVariable Long entityId) {
        return ResponseEntity.ok(auditLogService.findByEntity(entityType, entityId));
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAnyRole('SUPERADMIN', 'PFN')")
    public ResponseEntity<List<AuditLogDto>> findByUser(
            @PathVariable Long userId) {
        return ResponseEntity.ok(auditLogService.findByUser(userId));
    }
}
