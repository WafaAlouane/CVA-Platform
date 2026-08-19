package tn.cva.platform.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.enums.DataStatus;

import java.util.List;

@Repository
public interface ActivityDataRepository extends JpaRepository<ActivityData, Long> {

    List<ActivityData> findByCampaignId(Long campaignId);

    List<ActivityData> findByFluxId(Long fluxId);

    List<ActivityData> findByStatus(DataStatus status);

    @Query("SELECT ad FROM ActivityData ad WHERE ad.campaign.id = :campaignId AND ad.flux.id = :fluxId")
    List<ActivityData> findByCampaignAndFlux(@Param("campaignId") Long campaignId, @Param("fluxId") Long fluxId);

    boolean existsByCampaignIdAndFluxId(Long campaignId, Long fluxId);

    java.util.Optional<ActivityData> findByCampaignIdAndFluxId(Long campaignId, Long fluxId);

    @Query("SELECT ad FROM ActivityData ad WHERE ad.campaign.year = :year")
    List<ActivityData> findByYear(@Param("year") Integer year);

    @Query("SELECT ad FROM ActivityData ad WHERE ad.campaign.id = :campaignId AND ad.status = :status")
    List<ActivityData> findByCampaignAndStatus(@Param("campaignId") Long campaignId, @Param("status") DataStatus status);

    @Query("SELECT DISTINCT ad.campaign.year FROM ActivityData ad ORDER BY ad.campaign.year DESC")
    List<Integer> findDistinctYears();

    List<ActivityData> findByCreatedById(Long userId);

    List<ActivityData> findByFlux_IpccSector_Id(Long ipccSectorId);

    // Non-paginated combined filters (used by export)
    List<ActivityData> findByCreatedByIdAndCampaignId(Long userId, Long campaignId);

    List<ActivityData> findByFlux_IpccSector_IdAndCampaignId(Long ipccSectorId, Long campaignId);

    // Paginated variants
    Page<ActivityData> findByCreatedById(Long userId, Pageable pageable);

    Page<ActivityData> findByFlux_IpccSector_Id(Long ipccSectorId, Pageable pageable);

    Page<ActivityData> findByCampaignId(Long campaignId, Pageable pageable);

    Page<ActivityData> findByCreatedByIdAndCampaignId(Long userId, Long campaignId, Pageable pageable);

    Page<ActivityData> findByFlux_IpccSector_IdAndCampaignId(Long ipccSectorId, Long campaignId, Pageable pageable);
}
