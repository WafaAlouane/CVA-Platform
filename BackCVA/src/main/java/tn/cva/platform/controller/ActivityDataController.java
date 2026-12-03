package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.VentilationDimension;
import tn.cva.platform.dto.ActivityDataDto;
import tn.cva.platform.dto.QualityReportDto;
import tn.cva.platform.dto.ValidationRequest;
import tn.cva.platform.dto.VentilationLineDto;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.service.ActivityDataService;
import tn.cva.platform.service.QualityReportService;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/activity-data")
@RequiredArgsConstructor
public class ActivityDataController {

    private final ActivityDataService activityDataService;
    private final QualityReportService qualityReportService;
    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<Page<ActivityDataDto>> findAll(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(activityDataService.findAll(authentication.getName(), pageable));
    }

    @GetMapping("/campaign/{campaignId}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<Page<ActivityDataDto>> findByCampaignId(
            @PathVariable Long campaignId,
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return ResponseEntity.ok(
                activityDataService.findByCampaignId(campaignId, authentication.getName(), pageable));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<ActivityDataDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(activityDataService.findById(id));
    }

    @GetMapping("/{id}/quality-report")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_C')")
    public ResponseEntity<QualityReportDto> getQualityReport(
            @PathVariable Long id,
            @RequestParam(required = false) BigDecimal tolerance) {
        QualityReportDto report = tolerance != null
                ? qualityReportService.generateReport(id, tolerance)
                : qualityReportService.generateReport(id);
        return ResponseEntity.ok(report);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','ACTOR_A')")
    public ResponseEntity<ActivityDataDto> create(
            @Valid @RequestBody ActivityDataDto dto, Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        ActivityDataDto created = activityDataService.create(dto, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','ACTOR_A')")
    public ResponseEntity<ActivityDataDto> update(
            @PathVariable Long id,
            @Valid @RequestBody ActivityDataDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(
                activityDataService.update(id, dto, authentication.getName()));
    }

    @PostMapping("/{id}/ventilations")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','ACTOR_B')")
    public ResponseEntity<ActivityDataDto> addVentilations(
            @PathVariable Long id,
            @RequestParam VentilationDimension dimension,
            @Valid @RequestBody List<VentilationLineDto> ventilations) {
        ActivityDataDto updated = activityDataService.addVentilations(id, ventilations, dimension);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/{id}/submit")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','ACTOR_A')")
    public ResponseEntity<ActivityDataDto> submit(
            @PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(
                activityDataService.submit(id, authentication.getName()));
    }

    @PatchMapping("/{id}/validate")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<ActivityDataDto> validate(
            @PathVariable Long id,
            @RequestBody(required = false) ValidationRequest request,
            Authentication authentication) {
        String comment = request != null ? request.getComment() : null;
        return ResponseEntity.ok(
                activityDataService.validate(id, authentication.getName(), comment));
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS')")
    public ResponseEntity<ActivityDataDto> reject(
            @PathVariable Long id,
            @RequestBody ValidationRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(
                activityDataService.reject(id, authentication.getName(), request.getComment()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        activityDataService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private Long getUserIdFromAuthentication(Authentication authentication) {
        if (authentication != null && authentication.isAuthenticated()) {
            String email = authentication.getName();
            return userRepository.findByEmail(email)
                    .map(User::getId)
                    .orElse(null);
        }
        return null;
    }
}
