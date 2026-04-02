package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.*;
import tn.cva.platform.domain.enums.DataStatus;
import tn.cva.platform.domain.enums.VentilationDimension;
import tn.cva.platform.dto.ActivityDataDto;
import tn.cva.platform.dto.InstallationBilanLineDto;
import tn.cva.platform.dto.VentilationLineDto;
import tn.cva.platform.exception.DuplicateResourceException;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.ActivitySectorRepository;
import tn.cva.platform.repository.CampaignRepository;
import tn.cva.platform.repository.FluxRepository;
import tn.cva.platform.repository.InstallationBilanLineRepository;
import tn.cva.platform.repository.TechnologyRepository;
import tn.cva.platform.repository.TerritoryRepository;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.repository.VentilationLineRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ActivityDataService {

    private final ActivityDataRepository activityDataRepository;
    private final CampaignRepository campaignRepository;
    private final FluxRepository fluxRepository;
    private final VentilationLineRepository ventilationLineRepository;
    private final InstallationBilanLineRepository installationBilanLineRepository;
    private final TerritoryRepository territoryRepository;
    private final ActivitySectorRepository activitySectorRepository;
    private final TechnologyRepository technologyRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ActivityDataDto> findAll() {
        return activityDataRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ActivityDataDto> findByCampaignId(Long campaignId) {
        return activityDataRepository.findByCampaignId(campaignId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ActivityDataDto findById(Long id) {
        ActivityData activityData = activityDataRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + id));
        return toDto(activityData);
    }

    @Transactional
    public ActivityDataDto create(ActivityDataDto dto, Long userId) {
        // Check if activity data already exists for this campaign and flux
        if (activityDataRepository.existsByCampaignIdAndFluxId(dto.getCampaignId(), dto.getFluxId())) {
            throw new DuplicateResourceException(
                "Une donnée d'activité existe déjà pour la campagne " + dto.getCampaignId() + 
                " et le flux " + dto.getFluxId() + ". Veuillez modifier l'entrée existante.");
        }
        
        Campaign campaign = campaignRepository.findById(dto.getCampaignId())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign", "id", dto.getCampaignId()));

        Flux flux = fluxRepository.findById(dto.getFluxId())
                .orElseThrow(() -> new ResourceNotFoundException("Flux", "id", dto.getFluxId()));

        ActivityData activityData = new ActivityData();
        activityData.setCampaign(campaign);
        activityData.setFlux(flux);
        activityData.setValueL0(dto.getValueL0());
        activityData.setUnit(dto.getUnit());
        activityData.setMethod(dto.getMethod());
        activityData.setDescription(dto.getDescription());
        activityData.setSource(dto.getSource());
        activityData.setStatus(DataStatus.DRAFT);
        activityData.setComment(dto.getComment());

        if (userId != null) {
            activityData.setCreatedBy(userRepository.findById(userId).orElse(null));
        }

        ActivityData saved = activityDataRepository.save(activityData);
        return toDto(saved);
    }

    @Transactional
    public ActivityDataDto update(Long id, ActivityDataDto dto) {
        ActivityData activityData = activityDataRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + id));

        activityData.setValueL0(dto.getValueL0());
        activityData.setUnit(dto.getUnit());
        activityData.setMethod(dto.getMethod());
        activityData.setDescription(dto.getDescription());
        activityData.setSource(dto.getSource());
        activityData.setComment(dto.getComment());

        ActivityData updated = activityDataRepository.save(activityData);
        return toDto(updated);
    }

    @Transactional
    public ActivityDataDto addVentilations(Long activityDataId, List<VentilationLineDto> ventilationDtos, VentilationDimension dimension) {
        ActivityData activityData = activityDataRepository.findById(activityDataId)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + activityDataId));

        // Remove existing ventilations for this dimension
        List<VentilationLine> existingVentilations = ventilationLineRepository
                .findByActivityDataIdAndDimension(activityDataId, dimension);
        ventilationLineRepository.deleteAll(existingVentilations);

        // Create new ventilations
        List<VentilationLine> newVentilations = new ArrayList<>();
        for (VentilationLineDto dto : ventilationDtos) {
            VentilationLine ventilation = new VentilationLine();
            ventilation.setActivityData(activityData);
            ventilation.setDimension(dimension);
            ventilation.setValue(dto.getValue());
            
            // Calculate percentage
            BigDecimal percentage = dto.getValue()
                    .divide(activityData.getValueL0(), 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100));
            ventilation.setPercentage(percentage);
            ventilation.setComment(dto.getComment());

            // Set appropriate reference based on dimension
            switch (dimension) {
                case TERRITORY:
                    Territory territory = territoryRepository.findById(dto.getTerritoryId())
                            .orElseThrow(() -> new RuntimeException("Territory not found"));
                    ventilation.setTerritory(territory);
                    break;
                case SECTOR:
                    Long sectorId = dto.getEffectiveActivitySectorId();
                    if (sectorId == null) {
                        throw new RuntimeException("Activity sector ID is required for SECTOR dimension");
                    }
                    ActivitySector activitySector = activitySectorRepository.findById(sectorId)
                            .orElseThrow(() -> new RuntimeException("Activity sector not found with id: " + sectorId));
                    ventilation.setActivitySector(activitySector);
                    break;
                case TECHNOLOGY:
                    Technology technology = technologyRepository.findById(dto.getTechnologyId())
                            .orElseThrow(() -> new RuntimeException("Technology not found"));
                    ventilation.setTechnology(technology);
                    break;
            }

            newVentilations.add(ventilation);
        }

        ventilationLineRepository.saveAll(newVentilations);
        
        // Refresh activityData to get updated ventilations
        activityData = activityDataRepository.findById(activityDataId).orElseThrow();
        return toDto(activityData);
    }

    @Transactional
    public ActivityDataDto replaceInstallationBilan(Long activityDataId, List<InstallationBilanLineDto> lines) {
        ActivityData activityData = activityDataRepository.findById(activityDataId)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + activityDataId));

        installationBilanLineRepository.deleteByActivityDataId(activityDataId);

        List<InstallationBilanLine> entities = new ArrayList<>();
        for (InstallationBilanLineDto dto : lines) {
            InstallationBilanLine line = new InstallationBilanLine();
            line.setActivityData(activityData);
            line.setPoste(dto.getPoste());
            line.setUnit(dto.getUnit());
            line.setQuantity(dto.getQuantity());
            line.setComment(dto.getComment());

            Flux flux = fluxRepository.findById(dto.getFluxId())
                    .orElseThrow(() -> new ResourceNotFoundException("Flux", "id", dto.getFluxId()));
            line.setFlux(flux);

            entities.add(line);
        }

        installationBilanLineRepository.saveAll(entities);
        activityData = activityDataRepository.findById(activityDataId).orElseThrow();
        return toDto(activityData);
    }

    @Transactional
    public void delete(Long id) {
        if (!activityDataRepository.existsById(id)) {
            throw new RuntimeException("ActivityData not found with id: " + id);
        }
        activityDataRepository.deleteById(id);
    }

    private ActivityDataDto toDto(ActivityData entity) {
        ActivityDataDto dto = new ActivityDataDto();
        dto.setId(entity.getId());
        dto.setCampaignId(entity.getCampaign().getId());
        dto.setCampaignYear(entity.getCampaign().getYear());
        dto.setCampaignName(entity.getCampaign().getName());
        dto.setFluxId(entity.getFlux().getId());
        dto.setFluxName(entity.getFlux().getName());
        dto.setFluxUnit(entity.getFlux().getUnit());
        dto.setValueL0(entity.getValueL0());
        dto.setUnit(entity.getUnit());
        dto.setMethod(entity.getMethod());
        dto.setDescription(entity.getDescription());
        dto.setSource(entity.getSource());
        dto.setStatus(entity.getStatus());
        dto.setComment(entity.getComment());

        if (entity.getCreatedBy() != null) {
            dto.setCreatedById(entity.getCreatedBy().getId());
            dto.setCreatedByName(entity.getCreatedBy().getFullName());
        }

        // Map ventilations
        dto.setVentilations(entity.getVentilations().stream()
                .map(this::toVentilationDto)
                .collect(Collectors.toList()));

        // Map installation bilan (L4)
        dto.setInstallationBilan(entity.getInstallationBilan().stream()
            .map(this::toInstallationBilanDto)
            .collect(Collectors.toList()));

        return dto;
    }

    private InstallationBilanLineDto toInstallationBilanDto(InstallationBilanLine entity) {
        InstallationBilanLineDto dto = new InstallationBilanLineDto();
        dto.setId(entity.getId());
        dto.setPoste(entity.getPoste());
        dto.setPosteName(entity.getPoste() != null ? entity.getPoste().name() : null);
        if (entity.getFlux() != null) {
            dto.setFluxId(entity.getFlux().getId());
            dto.setFluxName(entity.getFlux().getName());
        }
        dto.setUnit(entity.getUnit());
        dto.setQuantity(entity.getQuantity());
        dto.setComment(entity.getComment());
        return dto;
    }

    private VentilationLineDto toVentilationDto(VentilationLine entity) {
        VentilationLineDto dto = new VentilationLineDto();
        dto.setId(entity.getId());
        dto.setDimension(entity.getDimension());
        dto.setValue(entity.getValue());
        dto.setPercentage(entity.getPercentage());
        dto.setComment(entity.getComment());

        // Set appropriate reference fields based on dimension
        switch (entity.getDimension()) {
            case TERRITORY:
                if (entity.getTerritory() != null) {
                    dto.setTerritoryId(entity.getTerritory().getId());
                    dto.setTerritoryName(entity.getTerritory().getName());
                    dto.setTerritoryCode(entity.getTerritory().getCode());
                }
                break;
            case SECTOR:
                if (entity.getActivitySector() != null) {
                    // Set both old and new field names for backward compatibility
                    dto.setSectorId(entity.getActivitySector().getId());
                    dto.setSectorName(entity.getActivitySector().getName());
                    dto.setSectorCode(entity.getActivitySector().getCode());
                    dto.setActivitySectorId(entity.getActivitySector().getId());
                    dto.setActivitySectorName(entity.getActivitySector().getName());
                    dto.setActivitySectorCode(entity.getActivitySector().getCode());
                }
                break;
            case TECHNOLOGY:
                if (entity.getTechnology() != null) {
                    dto.setTechnologyId(entity.getTechnology().getId());
                    dto.setTechnologyName(entity.getTechnology().getName());
                    dto.setTechnologyCode(entity.getTechnology().getCode());
                }
                break;
        }

        return dto;
    }
}
