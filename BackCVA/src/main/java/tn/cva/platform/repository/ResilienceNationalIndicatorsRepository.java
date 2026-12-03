package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.ResilienceNationalIndicators;

import java.util.List;
import java.util.Optional;

@Repository
public interface ResilienceNationalIndicatorsRepository extends JpaRepository<ResilienceNationalIndicators, Long> {

    Optional<ResilienceNationalIndicators> findByYear(Integer year);

    List<ResilienceNationalIndicators> findAllByOrderByYearDesc();
}
