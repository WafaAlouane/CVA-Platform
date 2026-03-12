package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.Technology;

import java.util.List;
import java.util.Optional;

/**
 * Repository for Technology entities.
 * Technologies are associated with ActivitySectors for L3 ventilation.
 */
@Repository
public interface TechnologyRepository extends JpaRepository<Technology, Long> {
    
    Optional<Technology> findByCode(String code);
    
    boolean existsByCode(String code);
    
    List<Technology> findByActivitySectorId(Long activitySectorId);
    
    @Query("SELECT t FROM Technology t WHERE t.activitySector.code = :activitySectorCode ORDER BY t.name")
    List<Technology> findByActivitySectorCode(String activitySectorCode);
}
