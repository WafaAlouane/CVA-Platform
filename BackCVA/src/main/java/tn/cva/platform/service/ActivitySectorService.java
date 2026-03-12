package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivitySector;
import tn.cva.platform.dto.ActivitySectorDto;
import tn.cva.platform.repository.ActivitySectorRepository;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for managing Activity Sectors.
 * 
 * Activity sectors represent economic/usage categories for L2 ventilation:
 * - INDUSTRY: Industrial sector energy consumption
 * - TRANSPORT: Transport sector (all modes)
 * - BUILDINGS: Residential and commercial buildings
 * - AGRICULTURE: Agricultural energy use
 * - WASTE: Waste management activities
 * 
 * These sectors are used in VentilationLine (dimension=SECTOR) for L2 allocation.
 * They are NOT used for regulatory inventory classification (that uses IpccSector).
 */
@Service
@RequiredArgsConstructor
public class ActivitySectorService {

    private final ActivitySectorRepository activitySectorRepository;

    @Transactional(readOnly = true)
    public List<ActivitySectorDto> findAll() {
        return activitySectorRepository.findAllByOrderByCodeAsc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ActivitySectorDto> findActive() {
        return activitySectorRepository.findByActiveTrue().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ActivitySectorDto findById(Long id) {
        ActivitySector sector = activitySectorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Activity Sector not found with id: " + id));
        return toDto(sector);
    }

    @Transactional(readOnly = true)
    public ActivitySector findEntityById(Long id) {
        return activitySectorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Activity Sector not found with id: " + id));
    }

    @Transactional
    public ActivitySectorDto create(ActivitySectorDto dto) {
        if (activitySectorRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("Activity Sector with code " + dto.getCode() + " already exists");
        }

        ActivitySector sector = new ActivitySector();
        sector.setCode(dto.getCode());
        sector.setName(dto.getName());
        sector.setDescription(dto.getDescription());
        sector.setActive(dto.isActive());

        ActivitySector saved = activitySectorRepository.save(sector);
        return toDto(saved);
    }

    @Transactional
    public ActivitySectorDto update(Long id, ActivitySectorDto dto) {
        ActivitySector sector = activitySectorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Activity Sector not found with id: " + id));

        // Check for code uniqueness if changed
        if (!sector.getCode().equals(dto.getCode()) && activitySectorRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("Activity Sector with code " + dto.getCode() + " already exists");
        }

        sector.setCode(dto.getCode());
        sector.setName(dto.getName());
        sector.setDescription(dto.getDescription());
        sector.setActive(dto.isActive());

        ActivitySector updated = activitySectorRepository.save(sector);
        return toDto(updated);
    }

    @Transactional
    public void delete(Long id) {
        if (!activitySectorRepository.existsById(id)) {
            throw new RuntimeException("Activity Sector not found with id: " + id);
        }
        // TODO: Check if sector is used by any VentilationLine before deleting
        activitySectorRepository.deleteById(id);
    }

    private ActivitySectorDto toDto(ActivitySector entity) {
        ActivitySectorDto dto = new ActivitySectorDto();
        dto.setId(entity.getId());
        dto.setCode(entity.getCode());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        dto.setActive(entity.isActive());
        return dto;
    }
}
