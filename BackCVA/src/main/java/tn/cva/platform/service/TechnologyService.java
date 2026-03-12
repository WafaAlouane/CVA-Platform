package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivitySector;
import tn.cva.platform.domain.Technology;
import tn.cva.platform.dto.TechnologyDto;
import tn.cva.platform.repository.ActivitySectorRepository;
import tn.cva.platform.repository.TechnologyRepository;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for managing Technology entities.
 * Technologies are associated with ActivitySectors for L3 ventilation breakdown.
 */
@Service
@RequiredArgsConstructor
public class TechnologyService {

    private final TechnologyRepository technologyRepository;
    private final ActivitySectorRepository activitySectorRepository;

    @Transactional(readOnly = true)
    public List<TechnologyDto> findAll() {
        return technologyRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TechnologyDto> findByActivitySectorId(Long activitySectorId) {
        return technologyRepository.findByActivitySectorId(activitySectorId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TechnologyDto findById(Long id) {
        Technology technology = technologyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Technology not found with id: " + id));
        return toDto(technology);
    }

    @Transactional
    public TechnologyDto create(TechnologyDto dto) {
        if (technologyRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("Technology with code " + dto.getCode() + " already exists");
        }

        ActivitySector activitySector = activitySectorRepository.findById(dto.getSectorId())
                .orElseThrow(() -> new RuntimeException("Activity sector not found with id: " + dto.getSectorId()));

        Technology technology = new Technology();
        technology.setCode(dto.getCode());
        technology.setName(dto.getName());
        technology.setActivitySector(activitySector);
        technology.setDescription(dto.getDescription());

        Technology saved = technologyRepository.save(technology);
        return toDto(saved);
    }

    @Transactional
    public TechnologyDto update(Long id, TechnologyDto dto) {
        Technology technology = technologyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Technology not found with id: " + id));

        ActivitySector activitySector = activitySectorRepository.findById(dto.getSectorId())
                .orElseThrow(() -> new RuntimeException("Activity sector not found with id: " + dto.getSectorId()));

        technology.setCode(dto.getCode());
        technology.setName(dto.getName());
        technology.setActivitySector(activitySector);
        technology.setDescription(dto.getDescription());

        Technology updated = technologyRepository.save(technology);
        return toDto(updated);
    }

    @Transactional
    public void delete(Long id) {
        if (!technologyRepository.existsById(id)) {
            throw new RuntimeException("Technology not found with id: " + id);
        }
        technologyRepository.deleteById(id);
    }

    private TechnologyDto toDto(Technology entity) {
        TechnologyDto dto = new TechnologyDto();
        dto.setId(entity.getId());
        dto.setCode(entity.getCode());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        
        if (entity.getActivitySector() != null) {
            dto.setSectorId(entity.getActivitySector().getId());
            dto.setSectorName(entity.getActivitySector().getName());
        }
        
        return dto;
    }
}
