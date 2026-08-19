package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.Territory;
import tn.cva.platform.domain.VentilationLine;
import tn.cva.platform.domain.enums.TerritoryType;
import tn.cva.platform.dto.sig.SigFluxAggregateDto;
import tn.cva.platform.dto.sig.SigTerritoryDto;
import tn.cva.platform.repository.TerritoryRepository;

import java.math.BigDecimal;
import java.util.*;

/**
 * Module SIG : carte choroplethe des territoires (24 gouvernorats), agregeant les
 * ActivityData deja ventilees (VentilationLine dimension=TERRITORY), filtrees par le
 * meme RBAC que le reste de la plateforme (cf. ActivityDataService.findAllVisible).
 *
 * Les contours geographiques ne sont PAS geres ici : le frontend charge un GeoJSON
 * statique (assets/geo/tunisia-regions.geojson) et fait la fusion par nom de territoire.
 *
 * IMPORTANT : la somme des valeurs se fait PAR (flux, unite) - jamais toutes unites
 * confondues - car ActivityData.unit varie librement selon le flux (GWh, TJ, tonnes,
 * hectares, m3, tetes...) et aucune table de conversion n'existe dans le systeme.
 */
@Service
@RequiredArgsConstructor
public class SigService {

    private final ActivityDataService activityDataService;
    private final TerritoryRepository territoryRepository;

    @Transactional(readOnly = true)
    public List<SigTerritoryDto> getTerritoriesWithAggregatedData(String userEmail) {
        List<ActivityData> visibleActivityData = activityDataService.findAllVisible(userEmail);

        // territoryId (REGION) -> key(fluxId|unit) -> accumulateur
        Map<Long, Map<String, FluxAccumulator>> byRegion = new HashMap<>();

        for (ActivityData ad : visibleActivityData) {
            for (VentilationLine vl : ad.getL1Ventilations()) {
                Territory territory = vl.getTerritory();
                Territory region = resolveRegion(territory);
                if (region == null || vl.getValue() == null) {
                    continue;
                }

                Map<String, FluxAccumulator> fluxMap = byRegion.computeIfAbsent(region.getId(), k -> new LinkedHashMap<>());
                String key = ad.getFlux().getId() + "|" + ad.getUnit();
                FluxAccumulator acc = fluxMap.computeIfAbsent(key,
                        k -> new FluxAccumulator(ad.getFlux().getId(), ad.getFlux().getCode(), ad.getFlux().getName(), ad.getUnit()));
                acc.add(vl.getValue(), ad.getId());
            }
        }

        List<Territory> regions = territoryRepository.findByType(TerritoryType.REGION);

        List<SigTerritoryDto> result = new ArrayList<>();
        for (Territory region : regions) {
            Map<String, FluxAccumulator> fluxMap = byRegion.getOrDefault(region.getId(), Map.of());

            List<SigFluxAggregateDto> aggregates = fluxMap.values().stream()
                    .map(FluxAccumulator::toDto)
                    .toList();

            int totalDeclarations = aggregates.stream().mapToInt(SigFluxAggregateDto::getDeclarationCount).sum();

            result.add(SigTerritoryDto.builder()
                    .territoryId(region.getId())
                    .code(region.getCode())
                    .name(region.getName())
                    .aggregates(aggregates)
                    .declarationCount(totalDeclarations)
                    .build());
        }

        return result;
    }

    /**
     * Remonte a l'ancetre de type REGION d'un territoire (une VentilationLine peut en theorie
     * referencer une COMMUNE ; le module SIG n'a des geometries qu'au niveau REGION).
     */
    private Territory resolveRegion(Territory territory) {
        Territory current = territory;
        while (current != null && current.getType() != TerritoryType.REGION) {
            current = current.getParent();
        }
        return current;
    }

    /**
     * Accumule la somme et le nombre de declarations distinctes pour un (flux, unite) donne.
     */
    private static class FluxAccumulator {
        private final Long fluxId;
        private final String fluxCode;
        private final String fluxName;
        private final String unit;
        private BigDecimal sum = BigDecimal.ZERO;
        private final Set<Long> activityDataIds = new HashSet<>();

        FluxAccumulator(Long fluxId, String fluxCode, String fluxName, String unit) {
            this.fluxId = fluxId;
            this.fluxCode = fluxCode;
            this.fluxName = fluxName;
            this.unit = unit;
        }

        void add(BigDecimal value, Long activityDataId) {
            sum = sum.add(value);
            activityDataIds.add(activityDataId);
        }

        SigFluxAggregateDto toDto() {
            return SigFluxAggregateDto.builder()
                    .fluxId(fluxId)
                    .fluxCode(fluxCode)
                    .fluxName(fluxName)
                    .unit(unit)
                    .totalValue(sum)
                    .declarationCount(activityDataIds.size())
                    .build();
        }
    }
}
