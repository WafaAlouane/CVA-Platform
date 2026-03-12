package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.VentilationLine;
import tn.cva.platform.domain.enums.VentilationDimension;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface VentilationLineRepository extends JpaRepository<VentilationLine, Long> {
    
    List<VentilationLine> findByActivityDataId(Long activityDataId);
    
    List<VentilationLine> findByActivityDataIdAndDimension(Long activityDataId, VentilationDimension dimension);
    
    @Query("SELECT SUM(v.value) FROM VentilationLine v WHERE v.activityData.id = :activityDataId AND v.dimension = :dimension")
    BigDecimal sumByActivityDataAndDimension(@Param("activityDataId") Long activityDataId, 
                                              @Param("dimension") VentilationDimension dimension);
    
    @Query("SELECT v FROM VentilationLine v WHERE v.dimension = 'TERRITORY' AND v.territory.id = :territoryId")
    List<VentilationLine> findByTerritoryId(@Param("territoryId") Long territoryId);
    
    @Query("SELECT v FROM VentilationLine v WHERE v.dimension = 'SECTOR' AND v.activitySector.id = :activitySectorId")
    List<VentilationLine> findByActivitySectorId(@Param("activitySectorId") Long activitySectorId);
    
    @Query("SELECT v FROM VentilationLine v WHERE v.dimension = 'TECHNOLOGY' AND v.technology.id = :technologyId")
    List<VentilationLine> findByTechnologyId(@Param("technologyId") Long technologyId);
    
    void deleteByActivityDataId(Long activityDataId);
}
