package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.IpccSector;
import tn.cva.platform.dto.IpccSectorDto;
import tn.cva.platform.repository.IpccSectorRepository;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for managing IPCC/GIEC sectors.
 * 
 * IPCC sectors are the 5 official categories from UNFCCC for greenhouse gas inventories:
 * 1 - Energy, 2 - IPPU, 3 - Agriculture, 4 - LULUCF, 5 - Waste
 * 
 * These sectors are used to classify Flux entities for regulatory reporting.
 * They are NOT used for L2 ventilation (that uses ActivitySector).
 */
@Service
@RequiredArgsConstructor
public class IpccSectorService {

    private final IpccSectorRepository ipccSectorRepository;

    @Transactional(readOnly = true)
    public List<IpccSectorDto> findAll() {
        return ipccSectorRepository.findAllByOrderByCodeAsc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<IpccSectorDto> findActive() {
        return ipccSectorRepository.findByActiveTrue().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public IpccSectorDto findById(Long id) {
        IpccSector sector = ipccSectorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("IPCC Sector not found with id: " + id));
        return toDto(sector);
    }

    @Transactional(readOnly = true)
    public IpccSector findEntityById(Long id) {
        return ipccSectorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("IPCC Sector not found with id: " + id));
    }

    @Transactional
    public IpccSectorDto create(IpccSectorDto dto) {
        if (ipccSectorRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("IPCC Sector with code " + dto.getCode() + " already exists");
        }

        IpccSector sector = new IpccSector();
        sector.setCode(dto.getCode());
        sector.setName(dto.getName());
        sector.setNameFr(dto.getNameFr());
        sector.setDescription(dto.getDescription());
        sector.setActive(dto.isActive());

        IpccSector saved = ipccSectorRepository.save(sector);
        return toDto(saved);
    }

    @Transactional
    public IpccSectorDto update(Long id, IpccSectorDto dto) {
        IpccSector sector = ipccSectorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("IPCC Sector not found with id: " + id));

        // Check for code uniqueness if changed
        if (!sector.getCode().equals(dto.getCode()) && ipccSectorRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("IPCC Sector with code " + dto.getCode() + " already exists");
        }

        sector.setCode(dto.getCode());
        sector.setName(dto.getName());
        sector.setNameFr(dto.getNameFr());
        sector.setDescription(dto.getDescription());
        sector.setActive(dto.isActive());

        IpccSector updated = ipccSectorRepository.save(sector);
        return toDto(updated);
    }

    @Transactional
    public void delete(Long id) {
        if (!ipccSectorRepository.existsById(id)) {
            throw new RuntimeException("IPCC Sector not found with id: " + id);
        }
        // TODO: Check if sector is used by any Flux before deleting
        ipccSectorRepository.deleteById(id);
    }

    private IpccSectorDto toDto(IpccSector entity) {
        IpccSectorDto dto = new IpccSectorDto();
        dto.setId(entity.getId());
        dto.setCode(entity.getCode());
        dto.setName(entity.getName());
        dto.setNameFr(entity.getNameFr());
        dto.setDescription(entity.getDescription());
        dto.setActive(entity.isActive());
        return dto;
    }
}
