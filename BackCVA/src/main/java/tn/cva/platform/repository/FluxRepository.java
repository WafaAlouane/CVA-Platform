package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.Flux;

import java.util.Optional;

@Repository
public interface FluxRepository extends JpaRepository<Flux, Long> {
    
    Optional<Flux> findByCode(String code);
    
    boolean existsByCode(String code);
}
