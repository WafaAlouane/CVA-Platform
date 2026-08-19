package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.Campaign;
import tn.cva.platform.domain.enums.CampaignStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface CampaignRepository extends JpaRepository<Campaign, Long> {
    
    Optional<Campaign> findByYear(Integer year);
    
    List<Campaign> findByStatus(CampaignStatus status);
    
    @Query("SELECT c FROM Campaign c ORDER BY c.year DESC")
    List<Campaign> findAllOrderByYearDesc();
    
    boolean existsByYear(Integer year);

    long countByStatusNot(CampaignStatus status);
}
