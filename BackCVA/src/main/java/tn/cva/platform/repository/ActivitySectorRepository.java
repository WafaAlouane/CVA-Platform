package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.ActivitySector;

import java.util.List;
import java.util.Optional;

@Repository
public interface ActivitySectorRepository extends JpaRepository<ActivitySector, Long> {
    
    Optional<ActivitySector> findByCode(String code);
    
    boolean existsByCode(String code);

    List<ActivitySector> findByActiveTrue();

    List<ActivitySector> findAllByOrderByCodeAsc();
}
