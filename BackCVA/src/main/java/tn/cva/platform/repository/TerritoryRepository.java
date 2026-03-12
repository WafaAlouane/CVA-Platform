package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.Territory;
import tn.cva.platform.domain.enums.TerritoryType;

import java.util.List;
import java.util.Optional;

/**
 * Repository for Territory entity.
 * Provides query methods for hierarchical territory data.
 */
@Repository
public interface TerritoryRepository extends JpaRepository<Territory, Long> {
    
    Optional<Territory> findByCode(String code);
    
    Optional<Territory> findByCodeIgnoreCase(String code);
    
    boolean existsByCode(String code);
    
    List<Territory> findByType(TerritoryType type);
    
    List<Territory> findByParentId(Long parentId);
    
    List<Territory> findByParentIdOrderByName(Long parentId);
    
    @Query("SELECT t FROM Territory t WHERE t.parent IS NULL")
    List<Territory> findRootTerritories();
    
    @Query("SELECT t FROM Territory t WHERE t.type = 'COUNTRY' ORDER BY t.name")
    List<Territory> findAllCountries();
    
    @Query("SELECT t FROM Territory t WHERE t.type = 'REGION' ORDER BY t.name")
    List<Territory> findAllRegions();
    
    @Query("SELECT t FROM Territory t WHERE t.type = 'REGION' AND t.parent.id = :countryId ORDER BY t.name")
    List<Territory> findRegionsByCountry(@Param("countryId") Long countryId);
    
    @Query("SELECT t FROM Territory t WHERE t.type = 'COMMUNE' AND t.parent.id = :regionId ORDER BY t.name")
    List<Territory> findCommunesByRegion(@Param("regionId") Long regionId);
    
    @Query("SELECT t FROM Territory t WHERE t.type = 'COMMUNE' ORDER BY t.name")
    List<Territory> findAllCommunes();
    
    /**
     * Find all territories under a specific country (regions and communes)
     */
    @Query("SELECT t FROM Territory t WHERE " +
           "(t.parent.id = :countryId AND t.type = 'REGION') OR " +
           "(t.parent.parent.id = :countryId AND t.type = 'COMMUNE') " +
           "ORDER BY t.type, t.name")
    List<Territory> findAllTerritoriesUnderCountry(@Param("countryId") Long countryId);
    
    /**
     * Find regions and communes for a specific country (for ventilation)
     */
    @Query("SELECT t FROM Territory t WHERE t.type IN ('REGION', 'COMMUNE') AND " +
           "(t.parent.id = :countryId OR t.parent.parent.id = :countryId) " +
           "ORDER BY t.type DESC, t.name")
    List<Territory> findRegionsAndCommunesByCountry(@Param("countryId") Long countryId);
    
    /**
     * Search territories by name (case-insensitive)
     */
    @Query("SELECT t FROM Territory t WHERE LOWER(t.name) LIKE LOWER(CONCAT('%', :search, '%')) ORDER BY t.type, t.name")
    List<Territory> searchByName(@Param("search") String search);
    
    /**
     * Search territories by name within a country
     */
    @Query("SELECT t FROM Territory t WHERE LOWER(t.name) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "AND (t.id = :countryId OR t.parent.id = :countryId OR t.parent.parent.id = :countryId) " +
           "ORDER BY t.type, t.name")
    List<Territory> searchByNameInCountry(@Param("search") String search, @Param("countryId") Long countryId);
    
    /**
     * Count territories by type under a country
     */
    @Query("SELECT COUNT(t) FROM Territory t WHERE t.type = :type AND " +
           "(t.parent.id = :countryId OR t.parent.parent.id = :countryId)")
    long countByTypeInCountry(@Param("type") TerritoryType type, @Param("countryId") Long countryId);
}
