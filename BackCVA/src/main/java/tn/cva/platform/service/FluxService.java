package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.Flux;
import tn.cva.platform.domain.IpccSector;
import tn.cva.platform.dto.FluxDto;
import tn.cva.platform.repository.FluxRepository;
import tn.cva.platform.repository.IpccSectorRepository;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FluxService {

    private final FluxRepository fluxRepository;
    private final IpccSectorRepository ipccSectorRepository;

    @Transactional(readOnly = true)
    public List<FluxDto> findAll() {
        return fluxRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public FluxDto findById(Long id) {
        Flux flux = fluxRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Flux not found with id: " + id));
        return toDto(flux);
    }

    @Transactional
    public FluxDto create(FluxDto dto) {
        if (fluxRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("Flux with code " + dto.getCode() + " already exists");
        }

        // IPCC Sector is mandatory for BTR compliance
        if (dto.getIpccSectorId() == null) {
            throw new RuntimeException("IPCC Sector is required for regulatory compliance");
        }

        IpccSector ipccSector = ipccSectorRepository.findById(dto.getIpccSectorId())
                .orElseThrow(() -> new RuntimeException("IPCC Sector not found with id: " + dto.getIpccSectorId()));

        Flux flux = new Flux();
        flux.setCode(dto.getCode());
        flux.setName(dto.getName());
        flux.setUnit(dto.getUnit());
        flux.setDescription(dto.getDescription());
        flux.setIpccSector(ipccSector);
        
        // Set ventilation requirements
        flux.setRequiresL1(dto.isRequiresL1());
        flux.setRequiresL2(dto.isRequiresL2());
        flux.setRequiresL3(dto.isRequiresL3());
        flux.setRequiresL4(dto.isRequiresL4());

        Flux saved = fluxRepository.save(flux);
        return toDto(saved);
    }

    @Transactional
    public FluxDto update(Long id, FluxDto dto) {
        Flux flux = fluxRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Flux not found with id: " + id));

        // IPCC Sector is mandatory for BTR compliance
        if (dto.getIpccSectorId() == null) {
            throw new RuntimeException("IPCC Sector is required for regulatory compliance");
        }

        IpccSector ipccSector = ipccSectorRepository.findById(dto.getIpccSectorId())
                .orElseThrow(() -> new RuntimeException("IPCC Sector not found with id: " + dto.getIpccSectorId()));

        flux.setCode(dto.getCode());
        flux.setName(dto.getName());
        flux.setUnit(dto.getUnit());
        flux.setDescription(dto.getDescription());
        flux.setIpccSector(ipccSector);
        
        // Update ventilation requirements
        flux.setRequiresL1(dto.isRequiresL1());
        flux.setRequiresL2(dto.isRequiresL2());
        flux.setRequiresL3(dto.isRequiresL3());
        flux.setRequiresL4(dto.isRequiresL4());

        Flux updated = fluxRepository.save(flux);
        return toDto(updated);
    }

    @Transactional
    public void delete(Long id) {
        if (!fluxRepository.existsById(id)) {
            throw new RuntimeException("Flux not found with id: " + id);
        }
        fluxRepository.deleteById(id);
    }

    private FluxDto toDto(Flux entity) {
        FluxDto dto = new FluxDto();
        dto.setId(entity.getId());
        dto.setCode(entity.getCode());
        dto.setName(entity.getName());
        dto.setUnit(entity.getUnit());
        dto.setDescription(entity.getDescription());
        
        // Map IPCC Sector
        if (entity.getIpccSector() != null) {
            dto.setIpccSectorId(entity.getIpccSector().getId());
            dto.setIpccSectorCode(entity.getIpccSector().getCode());
            dto.setIpccSectorName(entity.getIpccSector().getName());
        }
        
        // Map ventilation requirements
        dto.setRequiresL1(entity.isRequiresL1());
        dto.setRequiresL2(entity.isRequiresL2());
        dto.setRequiresL3(entity.isRequiresL3());
        dto.setRequiresL4(entity.isRequiresL4());
        
        return dto;
    }
}
