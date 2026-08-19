package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.CampaignStatus;
import tn.cva.platform.domain.enums.DataStatus;
import tn.cva.platform.dto.DashboardStatsDto;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.CampaignRepository;
import tn.cva.platform.repository.UserRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final ActivityDataRepository activityDataRepository;
    private final CampaignRepository campaignRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public DashboardStatsDto getStats(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<ActivityData> visibleData = switch (user.getRole()) {
            case SUPERADMIN, PFN -> activityDataRepository.findAll();
            case PFS -> user.getIpccSector() == null ? List.of()
                : activityDataRepository
                    .findByFlux_IpccSector_Id(user.getIpccSector().getId());
            case ACTOR_A, ACTOR_B, ACTOR_C ->
                activityDataRepository.findByCreatedById(user.getId());
        };

        DashboardStatsDto dto = new DashboardStatsDto();
        dto.setTotalData(visibleData.size());
        dto.setDraft(visibleData.stream()
            .filter(d -> d.getStatus() == DataStatus.DRAFT).count());
        dto.setSubmitted(visibleData.stream()
            .filter(d -> d.getStatus() == DataStatus.SUBMITTED).count());
        dto.setValidated(visibleData.stream()
            .filter(d -> d.getStatus() == DataStatus.VALIDATED).count());
        dto.setRejected(visibleData.stream()
            .filter(d -> d.getStatus() == DataStatus.REJECTED).count());
        dto.setActiveCampaigns(campaignRepository.countByStatusNot(CampaignStatus.OFFICIAL));
        return dto;
    }
}
