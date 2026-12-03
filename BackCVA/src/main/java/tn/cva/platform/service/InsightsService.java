package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.Flux;
import tn.cva.platform.domain.IpccSector;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.DataStatus;
import tn.cva.platform.dto.insights.KpiSummaryDto;
import tn.cva.platform.dto.insights.RecentActivityDto;
import tn.cva.platform.dto.insights.SectorBreakdownDto;
import tn.cva.platform.dto.insights.SectorYearBreakdownDto;
import tn.cva.platform.dto.insights.TopFluxDto;
import tn.cva.platform.dto.insights.YearlyEvolutionDto;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.UserRepository;

import java.time.Duration;
import java.time.Year;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Read-only aggregation of ActivityData for the dashboard insights module.
 * There is no emission-factor/CO2eq model in the current schema, so KPIs
 * are computed on declaration counts rather than converted emission values.
 */
@Service
@RequiredArgsConstructor
public class InsightsService {

    private final ActivityDataRepository activityDataRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public KpiSummaryDto getKpiSummary(String userEmail) {
        List<ActivityData> visibleData = getVisibleData(userEmail);
        int currentYear = Year.now().getValue();
        int previousYear = currentYear - 1;

        long total = visibleData.size();
        long validated = visibleData.stream()
            .filter(d -> d.getStatus() == DataStatus.VALIDATED).count();
        long distinctSectors = visibleData.stream()
            .map(d -> d.getFlux().getIpccSector().getId())
            .distinct().count();
        long currentYearCount = countByYear(visibleData, currentYear);
        long previousYearCount = countByYear(visibleData, previousYear);

        Double yoyChange = previousYearCount == 0 ? null
            : ((double) (currentYearCount - previousYearCount) / previousYearCount) * 100.0;

        Double avgValidationDelayDays = computeAverageValidationDelayDays(visibleData);

        KpiSummaryDto dto = new KpiSummaryDto();
        dto.setTotalDeclarations(total);
        dto.setValidatedDeclarations(validated);
        dto.setValidationRate(total == 0 ? 0.0 : (double) validated / total * 100.0);
        dto.setDistinctIpccSectors(distinctSectors);
        dto.setCurrentYear(currentYear);
        dto.setCurrentYearDeclarations(currentYearCount);
        dto.setPreviousYearDeclarations(previousYearCount);
        dto.setYearOverYearChangePercent(yoyChange);
        dto.setAverageValidationDelayDays(avgValidationDelayDays);
        return dto;
    }

    @Transactional(readOnly = true)
    public List<TopFluxDto> getTopFlux(String userEmail, int limit) {
        List<ActivityData> visibleData = getVisibleData(userEmail);
        Map<Flux, Long> byFlux = visibleData.stream()
            .collect(Collectors.groupingBy(ActivityData::getFlux, Collectors.counting()));

        return byFlux.entrySet().stream()
            .sorted(Map.Entry.<Flux, Long>comparingByValue().reversed())
            .limit(limit)
            .map(e -> new TopFluxDto(e.getKey().getCode(), e.getKey().getName(), e.getValue()))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<RecentActivityDto> getRecentActivity(String userEmail, int limit) {
        List<ActivityData> visibleData = getVisibleData(userEmail);

        return visibleData.stream()
            .sorted(Comparator.comparing(ActivityData::getUpdatedAt).reversed())
            .limit(limit)
            .map(d -> new RecentActivityDto(
                d.getFlux().getName(),
                d.getStatus(),
                d.getUpdatedAt(),
                resolveActorName(d)))
            .toList();
    }

    private String resolveActorName(ActivityData d) {
        User actor = d.getStatus() == DataStatus.VALIDATED || d.getStatus() == DataStatus.REJECTED
            ? d.getValidatedBy()
            : d.getCreatedBy();
        return actor != null ? actor.getFirstName() + " " + actor.getLastName() : "N/A";
    }

    private Double computeAverageValidationDelayDays(List<ActivityData> data) {
        List<Double> delays = data.stream()
            .filter(d -> d.getStatus() == DataStatus.VALIDATED && d.getValidatedAt() != null)
            .map(d -> Duration.between(d.getCreatedAt(), d.getValidatedAt()).toMinutes() / 1440.0)
            .toList();

        return delays.isEmpty() ? null
            : delays.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
    }

    @Transactional(readOnly = true)
    public List<YearlyEvolutionDto> getYearlyEvolution(String userEmail) {
        List<ActivityData> visibleData = getVisibleData(userEmail);
        Map<Integer, List<ActivityData>> byYear = visibleData.stream()
            .collect(Collectors.groupingBy(d -> d.getCampaign().getYear()));

        return byYear.entrySet().stream()
            .map(e -> {
                long count = e.getValue().size();
                long validated = e.getValue().stream()
                    .filter(d -> d.getStatus() == DataStatus.VALIDATED).count();
                double rate = count == 0 ? 0.0 : (double) validated / count * 100.0;
                return new YearlyEvolutionDto(e.getKey(), count, rate);
            })
            .sorted(Comparator.comparing(YearlyEvolutionDto::getYear))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<SectorYearBreakdownDto> getSectorYearBreakdown(String userEmail) {
        List<ActivityData> visibleData = getVisibleData(userEmail);
        Map<Integer, Map<IpccSector, Long>> byYearAndSector = visibleData.stream()
            .collect(Collectors.groupingBy(
                d -> d.getCampaign().getYear(),
                Collectors.groupingBy(d -> d.getFlux().getIpccSector(), Collectors.counting())));

        return byYearAndSector.entrySet().stream()
            .flatMap(yearEntry -> yearEntry.getValue().entrySet().stream()
                .map(sectorEntry -> new SectorYearBreakdownDto(
                    yearEntry.getKey(),
                    sectorEntry.getKey().getCode(),
                    sectorEntry.getKey().getNameFr() != null
                        ? sectorEntry.getKey().getNameFr() : sectorEntry.getKey().getName(),
                    sectorEntry.getValue())))
            .sorted(Comparator.comparing(SectorYearBreakdownDto::getYear)
                .thenComparing(SectorYearBreakdownDto::getIpccSectorCode))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<SectorBreakdownDto> getSectorBreakdown(String userEmail) {
        List<ActivityData> visibleData = getVisibleData(userEmail);
        Map<IpccSector, Long> bySector = visibleData.stream()
            .collect(Collectors.groupingBy(d -> d.getFlux().getIpccSector(), Collectors.counting()));

        return bySector.entrySet().stream()
            .map(e -> new SectorBreakdownDto(
                e.getKey().getCode(),
                e.getKey().getNameFr() != null ? e.getKey().getNameFr() : e.getKey().getName(),
                e.getValue()))
            .sorted(Comparator.comparing(SectorBreakdownDto::getIpccSectorCode))
            .toList();
    }

    private long countByYear(List<ActivityData> data, int year) {
        return data.stream().filter(d -> d.getCampaign().getYear() == year).count();
    }

    private List<ActivityData> getVisibleData(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return switch (user.getRole()) {
            case SUPERADMIN, PFN -> activityDataRepository.findAll();
            case PFS -> user.getIpccSector() == null ? List.of()
                : activityDataRepository.findByFlux_IpccSector_Id(user.getIpccSector().getId());
            case ACTOR_A, ACTOR_B, ACTOR_C ->
                activityDataRepository.findByCreatedById(user.getId());
        };
    }
}
