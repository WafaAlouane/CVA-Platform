package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.Territory;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.TerritoryType;
import tn.cva.platform.dto.territory.TerritoryDto;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.repository.TerritoryRepository;
import tn.cva.platform.repository.UserRepository;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for Territory entity.
 * Territories are READ-ONLY - they are seeded from official CSV data.
 * All queries are filtered by user's country when applicable.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class TerritoryService {

    private final TerritoryRepository territoryRepository;
    private final UserRepository userRepository;

    /**
     * Find all territories (admin view)
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findAll() {
        return territoryRepository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Find all territories for a specific user (filtered by user's country)
     * If user has no country assigned, returns all territories
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findAllForUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        
        Territory userCountry = user.getCountry();
        if (userCountry == null) {
            log.warn("User {} has no country assigned, returning all territories", userId);
            return findAll();  // Return all if no country filter
        }
        
        List<Territory> territories = territoryRepository.findAllTerritoriesUnderCountry(userCountry.getId());
        // Include the country itself
        territories.add(0, userCountry);
        
        return territories.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Find territories by type
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findByType(TerritoryType type) {
        return territoryRepository.findByType(type).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Find territories by type for a specific user's country
     * If user has no country assigned, returns all territories of that type
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findByTypeForUser(TerritoryType type, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        
        Territory userCountry = user.getCountry();
        if (userCountry == null) {
            return findByType(type);  // Return all of that type if no country filter
        }

        List<Territory> territories;
        switch (type) {
            case COUNTRY:
                territories = List.of(userCountry);
                break;
            case REGION:
                territories = territoryRepository.findRegionsByCountry(userCountry.getId());
                break;
            case COMMUNE:
                territories = territoryRepository.findAllTerritoriesUnderCountry(userCountry.getId())
                        .stream()
                        .filter(t -> t.getType() == TerritoryType.COMMUNE)
                        .collect(Collectors.toList());
                break;
            default:
                territories = List.of();
        }
        
        return territories.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Find territory by ID
     */
    @Transactional(readOnly = true)
    public TerritoryDto findById(Long id) {
        Territory territory = territoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Territory not found: " + id));
        return toDto(territory);
    }

    /**
     * Find territory by code
     */
    @Transactional(readOnly = true)
    public TerritoryDto findByCode(String code) {
        Territory territory = territoryRepository.findByCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Territory not found with code: " + code));
        return toDto(territory);
    }

    /**
     * Find all countries
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findAllCountries() {
        return territoryRepository.findAllCountries().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Find regions by country
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findRegionsByCountry(Long countryId) {
        return territoryRepository.findRegionsByCountry(countryId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Find communes by region
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findCommunesByRegion(Long regionId) {
        return territoryRepository.findCommunesByRegion(regionId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Find children of a territory
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> findChildren(Long parentId) {
        return territoryRepository.findByParentIdOrderByName(parentId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Search territories by name
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> search(String query) {
        return territoryRepository.searchByName(query).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Search territories by name within user's country
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> searchForUser(String query, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        
        Territory userCountry = user.getCountry();
        if (userCountry == null) {
            return List.of();
        }
        
        return territoryRepository.searchByNameInCountry(query, userCountry.getId()).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Get regions and communes for ventilation (filtered by user's country)
     */
    @Transactional(readOnly = true)
    public List<TerritoryDto> getTerritoriesForVentilation(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        
        Territory userCountry = user.getCountry();
        if (userCountry == null) {
            return List.of();
        }
        
        return territoryRepository.findRegionsAndCommunesByCountry(userCountry.getId()).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Validate that a territory belongs to user's country
     */
    @Transactional(readOnly = true)
    public boolean validateTerritoryBelongsToUserCountry(Long territoryId, Long userId) {
        Territory territory = territoryRepository.findById(territoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Territory not found: " + territoryId));
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        
        Territory userCountry = user.getCountry();
        if (userCountry == null) {
            return false;
        }
        
        Territory territoryCountry = territory.getCountry();
        return territoryCountry != null && territoryCountry.getId().equals(userCountry.getId());
    }

    /**
     * Convert entity to DTO
     */
    private TerritoryDto toDto(Territory entity) {
        TerritoryDto dto = new TerritoryDto();
        dto.setId(entity.getId());
        dto.setCode(entity.getCode());
        dto.setName(entity.getName());
        dto.setType(entity.getType());
        dto.setDescription(entity.getDescription());
        dto.setSuperficie(entity.getSuperficie());
        dto.setPopulation(entity.getPopulation());
        dto.setNbCommunes(entity.getNbCommunes());
        
        if (entity.getParent() != null) {
            dto.setParentId(entity.getParent().getId());
            dto.setParentName(entity.getParent().getName());
            dto.setParentCode(entity.getParent().getCode());
        }
        
        // Set country info
        Territory country = entity.getCountry();
        if (country != null) {
            dto.setCountryId(country.getId());
            dto.setCountryCode(country.getCode());
            dto.setCountryName(country.getName());
        }
        
        return dto;
    }
}
