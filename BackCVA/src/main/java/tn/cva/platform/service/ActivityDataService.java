package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.*;
import tn.cva.platform.domain.enums.DataStatus;
import tn.cva.platform.domain.enums.UserRole;
import tn.cva.platform.domain.enums.VentilationDimension;
import tn.cva.platform.dto.ActivityDataDto;
import tn.cva.platform.dto.VentilationLineDto;
import tn.cva.platform.exception.DuplicateResourceException;
import tn.cva.platform.exception.ResourceNotFoundException;
import tn.cva.platform.n8n.N8nWebhookService;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.ActivitySectorRepository;
import tn.cva.platform.repository.CampaignRepository;
import tn.cva.platform.repository.FluxRepository;
import tn.cva.platform.repository.TechnologyRepository;
import tn.cva.platform.repository.TerritoryRepository;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.repository.VentilationLineRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ActivityDataService {

    private final ActivityDataRepository activityDataRepository;
    private final CampaignRepository campaignRepository;
    private final FluxRepository fluxRepository;
    private final VentilationLineRepository ventilationLineRepository;
    private final TerritoryRepository territoryRepository;
    private final ActivitySectorRepository activitySectorRepository;
    private final TechnologyRepository technologyRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;
    private final N8nWebhookService n8nWebhookService;

    // -------------------------------------------------------------------------
    // Read operations
    // -------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public Page<ActivityDataDto> findAll(String userEmail, Pageable pageable) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));
        return switch (currentUser.getRole()) {
            case SUPERADMIN, PFN -> activityDataRepository.findAll(pageable).map(this::toDto);
            case PFS -> {
                if (currentUser.getIpccSector() == null) yield Page.empty(pageable);
                yield activityDataRepository
                        .findByFlux_IpccSector_Id(currentUser.getIpccSector().getId(), pageable)
                        .map(this::toDto);
            }
            case ACTOR_A, ACTOR_B, ACTOR_C ->
                    activityDataRepository.findByCreatedById(currentUser.getId(), pageable)
                            .map(this::toDto);
        };
    }

    /**
     * Variante non paginee de findAll(), pour les cas d'usage qui doivent parcourir
     * l'integralite des ActivityData visibles pour un utilisateur (ex: agregation SIG).
     * Reutilise exactement la meme logique de visibilite par role que findAll().
     */
    @Transactional(readOnly = true)
    public List<ActivityData> findAllVisible(String userEmail) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));
        return switch (currentUser.getRole()) {
            case SUPERADMIN, PFN -> activityDataRepository.findAll();
            case PFS -> {
                if (currentUser.getIpccSector() == null) yield List.of();
                yield activityDataRepository.findByFlux_IpccSector_Id(currentUser.getIpccSector().getId());
            }
            case ACTOR_A, ACTOR_B, ACTOR_C ->
                    activityDataRepository.findByCreatedById(currentUser.getId());
        };
    }

    @Transactional(readOnly = true)
    public Page<ActivityDataDto> findByCampaignId(Long campaignId, String userEmail, Pageable pageable) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));
        return switch (currentUser.getRole()) {
            case SUPERADMIN, PFN ->
                    activityDataRepository.findByCampaignId(campaignId, pageable).map(this::toDto);
            case PFS -> {
                if (currentUser.getIpccSector() == null) yield Page.empty(pageable);
                yield activityDataRepository
                        .findByFlux_IpccSector_IdAndCampaignId(
                                currentUser.getIpccSector().getId(), campaignId, pageable)
                        .map(this::toDto);
            }
            case ACTOR_A, ACTOR_B, ACTOR_C ->
                    activityDataRepository
                            .findByCreatedByIdAndCampaignId(currentUser.getId(), campaignId, pageable)
                            .map(this::toDto);
        };
    }

    @Transactional(readOnly = true)
    public ActivityDataDto findById(Long id) {
        ActivityData activityData = activityDataRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + id));
        return toDto(activityData);
    }

    // -------------------------------------------------------------------------
    // Write operations
    // -------------------------------------------------------------------------

    @Transactional
    public ActivityDataDto create(ActivityDataDto dto, Long userId) {
        if (activityDataRepository.existsByCampaignIdAndFluxId(dto.getCampaignId(), dto.getFluxId())) {
            throw new DuplicateResourceException(
                "Une donnée d'activité existe déjà pour la campagne " + dto.getCampaignId() +
                " et le flux " + dto.getFluxId() + ". Veuillez modifier l'entrée existante.");
        }

        Campaign campaign = campaignRepository.findById(dto.getCampaignId())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign", "id", dto.getCampaignId()));

        Flux flux = fluxRepository.findById(dto.getFluxId())
                .orElseThrow(() -> new ResourceNotFoundException("Flux", "id", dto.getFluxId()));

        ActivityData activityData = new ActivityData();
        activityData.setCampaign(campaign);
        activityData.setFlux(flux);
        activityData.setValueL0(dto.getValueL0());
        activityData.setUnit(dto.getUnit());
        activityData.setMethod(dto.getMethod());
        activityData.setDescription(dto.getDescription());
        activityData.setSource(dto.getSource());
        activityData.setStatus(DataStatus.DRAFT);
        activityData.setComment(dto.getComment());

        if (userId != null) {
            activityData.setCreatedBy(userRepository.findById(userId).orElse(null));
        }

        ActivityData saved = activityDataRepository.save(activityData);
        return toDto(saved);
    }

    @Transactional
    public ActivityDataDto update(Long id, ActivityDataDto dto, String userEmail) {
        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found: " + userEmail));

        ActivityData activityData = activityDataRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + id));

        if (activityData.getStatus() == DataStatus.VALIDATED) {
            throw new IllegalStateException("Les données validées ne peuvent plus être modifiées");
        }

        if (List.of(UserRole.ACTOR_A, UserRole.ACTOR_B, UserRole.ACTOR_C)
                .contains(currentUser.getRole())) {
            if (activityData.getCreatedBy() == null ||
                    !activityData.getCreatedBy().getId().equals(currentUser.getId())) {
                throw new AccessDeniedException("Vous ne pouvez modifier que vos propres données");
            }
        }

        activityData.setValueL0(dto.getValueL0());
        activityData.setUnit(dto.getUnit());
        activityData.setMethod(dto.getMethod());
        activityData.setDescription(dto.getDescription());
        activityData.setSource(dto.getSource());
        activityData.setComment(dto.getComment());

        ActivityData updated = activityDataRepository.save(activityData);
        return toDto(updated);
    }

    // -------------------------------------------------------------------------
    // Workflow de validation
    // -------------------------------------------------------------------------

    @Transactional
    public ActivityDataDto submit(Long id, String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé : " + callerEmail));
        ActivityData data = activityDataRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ActivityData", "id", id));

        if (data.getCreatedBy() == null || !data.getCreatedBy().getId().equals(caller.getId())) {
            throw new AccessDeniedException("Vous ne pouvez soumettre que vos propres données");
        }
        if (data.getStatus() != DataStatus.DRAFT) {
            throw new IllegalStateException("Seules les données en DRAFT peuvent être soumises");
        }

        data.setStatus(DataStatus.SUBMITTED);
        activityDataRepository.save(data);
        auditLogService.logSubmit("ActivityData", id, caller.getId());

        // Notifie PFN, SUPERADMIN et le PFS responsable du secteur
        final Long sectorId = data.getFlux().getIpccSector() != null
            ? data.getFlux().getIpccSector().getId() : null;
        userRepository.findByRoleIn(List.of(UserRole.PFS, UserRole.PFN, UserRole.SUPERADMIN))
            .stream()
            .filter(u -> u.getRole() == UserRole.PFN
                      || u.getRole() == UserRole.SUPERADMIN
                      || (sectorId != null
                          && u.getIpccSector() != null
                          && u.getIpccSector().getId().equals(sectorId)))
            .forEach(u -> notificationService.notify(
                u.getId(),
                "Nouvelle donnée à valider",
                caller.getFullName() + " a soumis des données : " + data.getFlux().getName(),
                "WARNING",
                "ActivityData",
                data.getId()
            ));

        // Webhook n8n — escalade de validation (non bloquant)
        String verificateurEmail = sectorId != null
            ? userRepository.findByRole(UserRole.PFS).stream()
                .filter(u -> u.getIpccSector() != null && u.getIpccSector().getId().equals(sectorId))
                .map(User::getEmail)
                .findFirst()
                .orElse(null)
            : null;
        String pfnEmail = userRepository.findByRole(UserRole.PFN).stream()
            .filter(u -> u.getDeletedAt() == null)
            .map(User::getEmail)
            .collect(java.util.stream.Collectors.joining(","));
        Map<String, Object> payload = Map.of(
            "activityDataId", data.getId(),
            "nouveauStatut", data.getStatus().name(),
            "campagneId", data.getCampaign().getId(),
            "secteurId", sectorId != null ? sectorId : 0L,
            "soumisLe", java.time.LocalDateTime.now().toString(),
            "verificateurEmail", verificateurEmail != null ? verificateurEmail : "",
            "pfnEmail", pfnEmail != null ? pfnEmail : ""
        );
        n8nWebhookService.notifierValidation(payload, callerEmail);

        return toDto(data);
    }

    @Transactional
    public ActivityDataDto validate(Long id, String callerEmail, String comment) {
        User caller = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé : " + callerEmail));
        ActivityData data = activityDataRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ActivityData", "id", id));

        if (data.getStatus() != DataStatus.SUBMITTED) {
            throw new IllegalStateException("Seules les données SUBMITTED peuvent être validées");
        }

        data.setStatus(DataStatus.VALIDATED);
        data.setValidatedBy(caller);
        data.setValidatedAt(java.time.LocalDateTime.now());
        if (comment != null && !comment.isBlank()) {
            data.setComment(comment);
        }
        activityDataRepository.save(data);
        auditLogService.logValidation("ActivityData", id, true, comment, caller.getId());

        if (data.getCreatedBy() != null) {
            notificationService.notify(
                data.getCreatedBy().getId(),
                "Données validées",
                "Vos données \"" + data.getFlux().getName()
                    + "\" ont été validées par " + caller.getFullName(),
                "SUCCESS",
                "ActivityData",
                data.getId()
            );
        }

        return toDto(data);
    }

    @Transactional
    public ActivityDataDto reject(Long id, String callerEmail, String comment) {
        User caller = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé : " + callerEmail));
        ActivityData data = activityDataRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ActivityData", "id", id));

        if (data.getStatus() != DataStatus.SUBMITTED) {
            throw new IllegalStateException("Seules les données SUBMITTED peuvent être rejetées");
        }
        if (comment == null || comment.isBlank()) {
            throw new IllegalArgumentException("Un motif de rejet est obligatoire");
        }

        data.setStatus(DataStatus.REJECTED);
        data.setComment(comment);
        activityDataRepository.save(data);
        auditLogService.logValidation("ActivityData", id, false, comment, caller.getId());

        if (data.getCreatedBy() != null) {
            notificationService.notify(
                data.getCreatedBy().getId(),
                "Données rejetées",
                "Vos données \"" + data.getFlux().getName()
                    + "\" ont été rejetées. Motif : " + comment,
                "DANGER",
                "ActivityData",
                data.getId()
            );
        }

        return toDto(data);
    }

    @Transactional
    public ActivityDataDto addVentilations(Long activityDataId, List<VentilationLineDto> ventilationDtos, VentilationDimension dimension) {
        ActivityData activityData = activityDataRepository.findById(activityDataId)
                .orElseThrow(() -> new RuntimeException("ActivityData not found with id: " + activityDataId));

        List<VentilationLine> existingVentilations = ventilationLineRepository
                .findByActivityDataIdAndDimension(activityDataId, dimension);
        ventilationLineRepository.deleteAll(existingVentilations);
        ventilationLineRepository.flush();

        List<VentilationLine> newVentilations = new ArrayList<>();
        for (VentilationLineDto dto : ventilationDtos) {
            VentilationLine ventilation = new VentilationLine();
            ventilation.setActivityData(activityData);
            ventilation.setDimension(dimension);
            ventilation.setValue(dto.getValue());

            BigDecimal percentage = dto.getValue()
                    .divide(activityData.getValueL0(), 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100));
            ventilation.setPercentage(percentage);
            ventilation.setComment(dto.getComment());

            switch (dimension) {
                case TERRITORY:
                    Territory territory = territoryRepository.findById(dto.getTerritoryId())
                            .orElseThrow(() -> new RuntimeException("Territory not found"));
                    ventilation.setTerritory(territory);
                    break;
                case SECTOR:
                    Long sectorId = dto.getEffectiveActivitySectorId();
                    if (sectorId == null) {
                        throw new RuntimeException("Activity sector ID is required for SECTOR dimension");
                    }
                    ActivitySector activitySector = activitySectorRepository.findById(sectorId)
                            .orElseThrow(() -> new RuntimeException("Activity sector not found with id: " + sectorId));
                    ventilation.setActivitySector(activitySector);
                    break;
                case TECHNOLOGY:
                    Technology technology = technologyRepository.findById(dto.getTechnologyId())
                            .orElseThrow(() -> new RuntimeException("Technology not found"));
                    ventilation.setTechnology(technology);
                    break;
            }

            newVentilations.add(ventilation);
        }

        ventilationLineRepository.saveAll(newVentilations);

        activityData = activityDataRepository.findById(activityDataId).orElseThrow();
        return toDto(activityData);
    }

    @Transactional
    public void delete(Long id) {
        if (!activityDataRepository.existsById(id)) {
            throw new RuntimeException("ActivityData not found with id: " + id);
        }
        activityDataRepository.deleteById(id);
    }

    // -------------------------------------------------------------------------
    // Mapping helpers
    // -------------------------------------------------------------------------

    private ActivityDataDto toDto(ActivityData entity) {
        ActivityDataDto dto = new ActivityDataDto();
        dto.setId(entity.getId());
        dto.setCampaignId(entity.getCampaign().getId());
        dto.setCampaignYear(entity.getCampaign().getYear());
        dto.setCampaignName(entity.getCampaign().getName());
        dto.setFluxId(entity.getFlux().getId());
        dto.setFluxName(entity.getFlux().getName());
        dto.setFluxUnit(entity.getFlux().getUnit());
        dto.setValueL0(entity.getValueL0());
        dto.setUnit(entity.getUnit());
        dto.setMethod(entity.getMethod());
        dto.setDescription(entity.getDescription());
        dto.setSource(entity.getSource());
        dto.setStatus(entity.getStatus());
        dto.setComment(entity.getComment());

        if (entity.getCreatedBy() != null) {
            dto.setCreatedById(entity.getCreatedBy().getId());
            dto.setCreatedByName(entity.getCreatedBy().getFullName());
        }
        if (entity.getValidatedBy() != null) {
            dto.setValidatedById(entity.getValidatedBy().getId());
            dto.setValidatedByName(entity.getValidatedBy().getFullName());
        }
        dto.setValidatedAt(entity.getValidatedAt());

        dto.setVentilations(entity.getVentilations().stream()
                .map(this::toVentilationDto)
                .collect(Collectors.toList()));

        return dto;
    }

    private VentilationLineDto toVentilationDto(VentilationLine entity) {
        VentilationLineDto dto = new VentilationLineDto();
        dto.setId(entity.getId());
        dto.setDimension(entity.getDimension());
        dto.setValue(entity.getValue());
        dto.setPercentage(entity.getPercentage());
        dto.setComment(entity.getComment());

        switch (entity.getDimension()) {
            case TERRITORY:
                if (entity.getTerritory() != null) {
                    dto.setTerritoryId(entity.getTerritory().getId());
                    dto.setTerritoryName(entity.getTerritory().getName());
                    dto.setTerritoryCode(entity.getTerritory().getCode());
                }
                break;
            case SECTOR:
                if (entity.getActivitySector() != null) {
                    dto.setSectorId(entity.getActivitySector().getId());
                    dto.setSectorName(entity.getActivitySector().getName());
                    dto.setSectorCode(entity.getActivitySector().getCode());
                    dto.setActivitySectorId(entity.getActivitySector().getId());
                    dto.setActivitySectorName(entity.getActivitySector().getName());
                    dto.setActivitySectorCode(entity.getActivitySector().getCode());
                }
                break;
            case TECHNOLOGY:
                if (entity.getTechnology() != null) {
                    dto.setTechnologyId(entity.getTechnology().getId());
                    dto.setTechnologyName(entity.getTechnology().getName());
                    dto.setTechnologyCode(entity.getTechnology().getCode());
                }
                break;
        }

        return dto;
    }
}
