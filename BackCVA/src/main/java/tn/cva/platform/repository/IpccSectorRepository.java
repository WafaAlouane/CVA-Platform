package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.IpccSector;

import java.util.List;
import java.util.Optional;

@Repository
public interface IpccSectorRepository extends JpaRepository<IpccSector, Long> {
    
    Optional<IpccSector> findByCode(String code);
    
    boolean existsByCode(String code);

    List<IpccSector> findByActiveTrue();

    List<IpccSector> findAllByOrderByCodeAsc();
}
