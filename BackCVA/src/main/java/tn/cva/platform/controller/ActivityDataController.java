package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.VentilationDimension;
import tn.cva.platform.dto.ActivityDataDto;
import tn.cva.platform.dto.InstallationBilanLineDto;
import tn.cva.platform.dto.QualityReportDto;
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
    public ResponseEntity<List<ActivityDataDto>> findAll() {
        return ResponseEntity.ok(activityDataService.findAll());
    }

    @GetMapping("/campaign/{campaignId}")
    public ResponseEntity<List<ActivityDataDto>> findByCampaignId(@PathVariable Long campaignId) {
        return ResponseEntity.ok(activityDataService.findByCampaignId(campaignId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ActivityDataDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(activityDataService.findById(id));
    }

    /**
     * Generate a quality report for the specified activity data.
     * Validates ventilation requirements and data consistency.
     * 
     * @param id ActivityData ID
     * @param tolerance Optional tolerance percentage (default 0.5%)
     * @return Quality report with validation results
     */
    @GetMapping("/{id}/quality-report")
    public ResponseEntity<QualityReportDto> getQualityReport(
            @PathVariable Long id,
            @RequestParam(required = false) BigDecimal tolerance) {
        QualityReportDto report = tolerance != null 
                ? qualityReportService.generateReport(id, tolerance)
                : qualityReportService.generateReport(id);
        return ResponseEntity.ok(report);
    }

    @PostMapping
    public ResponseEntity<ActivityDataDto> create(@Valid @RequestBody ActivityDataDto dto, Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        ActivityDataDto created = activityDataService.create(dto, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ActivityDataDto> update(@PathVariable Long id, @Valid @RequestBody ActivityDataDto dto) {
        ActivityDataDto updated = activityDataService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{id}/ventilations")
    public ResponseEntity<ActivityDataDto> addVentilations(
            @PathVariable Long id,
            @RequestParam VentilationDimension dimension,
            @Valid @RequestBody List<VentilationLineDto> ventilations) {
        ActivityDataDto updated = activityDataService.addVentilations(id, ventilations, dimension);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{id}/installation-bilan")
    public ResponseEntity<ActivityDataDto> replaceInstallationBilan(
            @PathVariable Long id,
            @Valid @RequestBody List<InstallationBilanLineDto> lines) {
        ActivityDataDto updated = activityDataService.replaceInstallationBilan(id, lines);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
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
