package tn.cva.platform.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import tn.cva.platform.domain.ActivityData;
import tn.cva.platform.domain.Campaign;
import tn.cva.platform.domain.Flux;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.DataStatus;
import tn.cva.platform.domain.enums.UserRole;
import tn.cva.platform.dto.ActivityDataDto;
import tn.cva.platform.exception.DuplicateResourceException;
import tn.cva.platform.n8n.N8nWebhookService;
import tn.cva.platform.repository.ActivityDataRepository;
import tn.cva.platform.repository.ActivitySectorRepository;
import tn.cva.platform.repository.CampaignRepository;
import tn.cva.platform.repository.FluxRepository;
import tn.cva.platform.repository.TechnologyRepository;
import tn.cva.platform.repository.TerritoryRepository;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.repository.VentilationLineRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Tests unitaires du workflow de validation des données d'activité
 * (create / update / submit / validate / reject), toutes les dépendances
 * étant mockées. C'est le cœur métier de la plateforme (données déclarées
 * par les acteurs, vérifiées par les PFS/PFN) — les règles de transition
 * d'état et de propriété des données y sont critiques.
 */
@ExtendWith(MockitoExtension.class)
class ActivityDataServiceTest {

    @Mock private ActivityDataRepository activityDataRepository;
    @Mock private CampaignRepository campaignRepository;
    @Mock private FluxRepository fluxRepository;
    @Mock private VentilationLineRepository ventilationLineRepository;
    @Mock private TerritoryRepository territoryRepository;
    @Mock private ActivitySectorRepository activitySectorRepository;
    @Mock private TechnologyRepository technologyRepository;
    @Mock private UserRepository userRepository;
    @Mock private AuditLogService auditLogService;
    @Mock private NotificationService notificationService;
    @Mock private N8nWebhookService n8nWebhookService;

    private ActivityDataService activityDataService;

    private User actorA;
    private Campaign campaign;
    private Flux flux;

    @BeforeEach
    void setUp() {
        activityDataService = new ActivityDataService(
                activityDataRepository, campaignRepository, fluxRepository, ventilationLineRepository,
                territoryRepository, activitySectorRepository, technologyRepository, userRepository,
                auditLogService, notificationService, n8nWebhookService
        );

        actorA = new User();
        actorA.setId(10L);
        actorA.setEmail("acteur@cva.tn");
        actorA.setFirstName("Acteur");
        actorA.setLastName("A");
        actorA.setRole(UserRole.ACTOR_A);

        campaign = new Campaign();
        campaign.setId(1L);
        campaign.setYear(2025);
        campaign.setName("Campagne 2025");

        flux = new Flux();
        flux.setId(2L);
        flux.setCode("ELEC");
        flux.setName("Électricité");
        flux.setUnit("MWh");

        lenient().when(userRepository.findByEmail("acteur@cva.tn")).thenReturn(Optional.of(actorA));
    }

    private ActivityData draftOwnedBy(User owner) {
        ActivityData data = new ActivityData();
        data.setId(100L);
        data.setCampaign(campaign);
        data.setFlux(flux);
        data.setValueL0(new BigDecimal("1000"));
        data.setUnit("MWh");
        data.setStatus(DataStatus.DRAFT);
        data.setCreatedBy(owner);
        return data;
    }

    // ---------------------------------------------------------------
    // create()
    // ---------------------------------------------------------------

    @Test
    void create_whenAlreadyExistsForCampaignAndFlux_shouldThrowDuplicateResourceException() {
        ActivityDataDto dto = new ActivityDataDto();
        dto.setCampaignId(1L);
        dto.setFluxId(2L);
        dto.setValueL0(new BigDecimal("500"));
        dto.setUnit("MWh");

        when(activityDataRepository.existsByCampaignIdAndFluxId(1L, 2L)).thenReturn(true);

        assertThatThrownBy(() -> activityDataService.create(dto, 10L))
                .isInstanceOf(DuplicateResourceException.class);

        verify(activityDataRepository, never()).save(any());
    }

    // ---------------------------------------------------------------
    // update() — verrouillage sur le statut et la propriété
    // ---------------------------------------------------------------

    @Test
    void update_onValidatedData_shouldThrowIllegalStateException() {
        ActivityData validated = draftOwnedBy(actorA);
        validated.setStatus(DataStatus.VALIDATED);

        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(validated));

        ActivityDataDto dto = new ActivityDataDto();
        dto.setValueL0(new BigDecimal("2000"));
        dto.setUnit("MWh");

        assertThatThrownBy(() -> activityDataService.update(100L, dto, "acteur@cva.tn"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void update_byActorNotOwningTheData_shouldThrowAccessDenied() {
        User otherActor = new User();
        otherActor.setId(99L);
        otherActor.setRole(UserRole.ACTOR_A);

        ActivityData ownedBySomeoneElse = draftOwnedBy(otherActor);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(ownedBySomeoneElse));

        ActivityDataDto dto = new ActivityDataDto();
        dto.setValueL0(new BigDecimal("2000"));
        dto.setUnit("MWh");

        assertThatThrownBy(() -> activityDataService.update(100L, dto, "acteur@cva.tn"))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void update_byOwnerOnDraftData_shouldSucceed() {
        ActivityData ownData = draftOwnedBy(actorA);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(ownData));
        when(activityDataRepository.save(any(ActivityData.class))).thenAnswer(inv -> inv.getArgument(0));

        ActivityDataDto dto = new ActivityDataDto();
        dto.setValueL0(new BigDecimal("1234"));
        dto.setUnit("MWh");

        ActivityDataDto result = activityDataService.update(100L, dto, "acteur@cva.tn");

        assertThat(result.getValueL0()).isEqualByComparingTo("1234");
    }

    // ---------------------------------------------------------------
    // submit()
    // ---------------------------------------------------------------

    @Test
    void submit_ownDraftData_shouldMoveToSubmitted() {
        ActivityData ownData = draftOwnedBy(actorA);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(ownData));
        when(userRepository.findByRoleIn(any())).thenReturn(List.of());
        // flux.ipccSector n'est pas défini dans ce test -> sectorId est null,
        // donc seul findByRole(PFN) est réellement appelé par submit() (calcul de pfnEmail).
        when(userRepository.findByRole(UserRole.PFN)).thenReturn(List.of());

        ActivityDataDto result = activityDataService.submit(100L, "acteur@cva.tn");

        assertThat(result.getStatus()).isEqualTo(DataStatus.SUBMITTED);
        verify(auditLogService).logSubmit("ActivityData", 100L, 10L);
    }

    @Test
    void submit_dataNotInDraft_shouldThrowIllegalStateException() {
        ActivityData already = draftOwnedBy(actorA);
        already.setStatus(DataStatus.SUBMITTED);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(already));

        assertThatThrownBy(() -> activityDataService.submit(100L, "acteur@cva.tn"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void submit_byNonOwner_shouldThrowAccessDenied() {
        User otherActor = new User();
        otherActor.setId(77L);
        ActivityData notOwned = draftOwnedBy(otherActor);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(notOwned));

        assertThatThrownBy(() -> activityDataService.submit(100L, "acteur@cva.tn"))
                .isInstanceOf(AccessDeniedException.class);
    }

    // ---------------------------------------------------------------
    // validate() / reject()
    // ---------------------------------------------------------------

    @Test
    void validate_submittedData_shouldMoveToValidatedAndNotifyOwner() {
        ActivityData submitted = draftOwnedBy(actorA);
        submitted.setStatus(DataStatus.SUBMITTED);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(submitted));

        User pfn = new User();
        pfn.setId(1L);
        pfn.setEmail("pfn@cva.tn");
        pfn.setFirstName("PFN");
        pfn.setLastName("National");
        when(userRepository.findByEmail("pfn@cva.tn")).thenReturn(Optional.of(pfn));

        ActivityDataDto result = activityDataService.validate(100L, "pfn@cva.tn", "OK");

        assertThat(result.getStatus()).isEqualTo(DataStatus.VALIDATED);
        // Le propriétaire de la donnée (actorA, id=10) doit être notifié de la validation.
        verify(notificationService).notify(
                eq(10L), anyString(), anyString(), eq("SUCCESS"), eq("ActivityData"), eq(100L));
    }

    @Test
    void validate_dataNotSubmitted_shouldThrowIllegalStateException() {
        ActivityData draft = draftOwnedBy(actorA); // still DRAFT
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(draft));

        User pfn = new User();
        pfn.setId(1L);
        pfn.setEmail("pfn@cva.tn");
        when(userRepository.findByEmail("pfn@cva.tn")).thenReturn(Optional.of(pfn));

        assertThatThrownBy(() -> activityDataService.validate(100L, "pfn@cva.tn", "OK"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void reject_withoutComment_shouldThrowIllegalArgumentException() {
        ActivityData submitted = draftOwnedBy(actorA);
        submitted.setStatus(DataStatus.SUBMITTED);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(submitted));

        User pfn = new User();
        pfn.setId(1L);
        pfn.setEmail("pfn@cva.tn");
        when(userRepository.findByEmail("pfn@cva.tn")).thenReturn(Optional.of(pfn));

        assertThatThrownBy(() -> activityDataService.reject(100L, "pfn@cva.tn", "  "))
                .isInstanceOf(IllegalArgumentException.class);

        verify(activityDataRepository, never()).save(any());
    }

    @Test
    void reject_withComment_shouldMoveToRejected() {
        ActivityData submitted = draftOwnedBy(actorA);
        submitted.setStatus(DataStatus.SUBMITTED);
        when(activityDataRepository.findById(100L)).thenReturn(Optional.of(submitted));

        User pfn = new User();
        pfn.setId(1L);
        pfn.setEmail("pfn@cva.tn");
        when(userRepository.findByEmail("pfn@cva.tn")).thenReturn(Optional.of(pfn));

        ActivityDataDto result = activityDataService.reject(100L, "pfn@cva.tn", "Données incohérentes");

        assertThat(result.getStatus()).isEqualTo(DataStatus.REJECTED);
        assertThat(result.getComment()).isEqualTo("Données incohérentes");
    }
}
