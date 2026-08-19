package tn.cva.platform.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.cva.platform.dto.insights.KpiSummaryDto;
import tn.cva.platform.dto.insights.RecentActivityDto;
import tn.cva.platform.dto.insights.SectorBreakdownDto;
import tn.cva.platform.dto.insights.SectorYearBreakdownDto;
import tn.cva.platform.dto.insights.TopFluxDto;
import tn.cva.platform.dto.insights.YearlyEvolutionDto;
import tn.cva.platform.service.InsightsService;

import java.util.List;

@RestController
@RequestMapping("/api/insights")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class InsightsController {

    private final InsightsService insightsService;

    @GetMapping("/kpi-summary")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<KpiSummaryDto> getKpiSummary(Authentication authentication) {
        return ResponseEntity.ok(insightsService.getKpiSummary(authentication.getName()));
    }

    @GetMapping("/yearly-evolution")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<YearlyEvolutionDto>> getYearlyEvolution(Authentication authentication) {
        return ResponseEntity.ok(insightsService.getYearlyEvolution(authentication.getName()));
    }

    @GetMapping("/sector-breakdown")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<SectorBreakdownDto>> getSectorBreakdown(Authentication authentication) {
        return ResponseEntity.ok(insightsService.getSectorBreakdown(authentication.getName()));
    }

    @GetMapping("/sector-breakdown-by-year")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<SectorYearBreakdownDto>> getSectorYearBreakdown(Authentication authentication) {
        return ResponseEntity.ok(insightsService.getSectorYearBreakdown(authentication.getName()));
    }

    @GetMapping("/top-flux")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<TopFluxDto>> getTopFlux(
            Authentication authentication,
            @RequestParam(defaultValue = "5") int limit) {
        return ResponseEntity.ok(insightsService.getTopFlux(authentication.getName(), limit));
    }

    @GetMapping("/recent-activity")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<RecentActivityDto>> getRecentActivity(
            Authentication authentication,
            @RequestParam(defaultValue = "8") int limit) {
        return ResponseEntity.ok(insightsService.getRecentActivity(authentication.getName(), limit));
    }
}
