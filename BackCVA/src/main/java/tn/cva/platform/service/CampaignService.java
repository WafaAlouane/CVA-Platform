package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.Campaign;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.CampaignStatus;
import tn.cva.platform.domain.enums.UserRole;
import tn.cva.platform.dto.CampaignDto;
import tn.cva.platform.n8n.N8nWebhookService;
import tn.cva.platform.repository.CampaignRepository;
import tn.cva.platform.repository.UserRepository;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CampaignService {

    private final CampaignRepository campaignRepository;
    private final UserRepository userRepository;
    private final N8nWebhookService n8nWebhookService;

    @Transactional(readOnly = true)
    public List<CampaignDto> findAll() {
        return campaignRepository.findAllOrderByYearDesc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CampaignDto findById(Long id) {
        Campaign campaign = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Campaign not found with id: " + id));
        return toDto(campaign);
    }

    @Transactional
    public CampaignDto create(CampaignDto dto, Long userId) {
        Campaign campaign = new Campaign();
        campaign.setYear(dto.getYear());
        campaign.setName(dto.getName());
        campaign.setStatus(CampaignStatus.DRAFT);
        campaign.setDescription(dto.getDescription());

        if (userId != null) {
            campaign.setCreatedBy(userRepository.findById(userId).orElse(null));
        }

        Campaign saved = campaignRepository.save(campaign);
        return toDto(saved);
    }

    @Transactional
    public CampaignDto update(Long id, CampaignDto dto) {
        Campaign campaign = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Campaign not found with id: " + id));

        campaign.setName(dto.getName());
        campaign.setDescription(dto.getDescription());
        // Note: year and status should not be updated via this method

        Campaign updated = campaignRepository.save(campaign);
        return toDto(updated);
    }

    @Transactional
    public CampaignDto updateStatus(Long id, CampaignStatus status) {
        Campaign campaign = campaignRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Campaign not found with id: " + id));

        campaign.setStatus(status);
        Campaign updated = campaignRepository.save(campaign);

        if (status == CampaignStatus.OFFICIAL) {
            // Webhook n8n — generation du rapport PDF (non bloquant)
            List<String> destinataires = userRepository.findByRoleIn(List.of(UserRole.PFN, UserRole.SUPERADMIN))
                    .stream()
                    .map(User::getEmail)
                    .toList();
            Map<String, Object> payload = Map.of(
                "campaignId", updated.getId(),
                "campaignNom", updated.getName(),
                "annee", updated.getYear(),
                "datePublication", java.time.LocalDateTime.now().toString(),
                "destinataires", destinataires
            );
            String declencheur = SecurityContextHolder.getContext().getAuthentication() != null
                ? SecurityContextHolder.getContext().getAuthentication().getName()
                : "system";
            n8nWebhookService.notifierRapportPdf(payload, declencheur);
        }

        return toDto(updated);
    }

    @Transactional
    public void delete(Long id) {
        if (!campaignRepository.existsById(id)) {
            throw new RuntimeException("Campaign not found with id: " + id);
        }
        campaignRepository.deleteById(id);
    }

    private CampaignDto toDto(Campaign entity) {
        CampaignDto dto = new CampaignDto();
        dto.setId(entity.getId());
        dto.setYear(entity.getYear());
        dto.setName(entity.getName());
        dto.setStatus(entity.getStatus());
        dto.setDescription(entity.getDescription());
        
        if (entity.getCreatedBy() != null) {
            dto.setCreatedById(entity.getCreatedBy().getId());
            dto.setCreatedByName(entity.getCreatedBy().getFullName());
        }
        
        return dto;
    }
}
