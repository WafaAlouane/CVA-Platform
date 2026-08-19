package tn.cva.platform.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.cva.platform.domain.ResilienceNationalIndicators;
import tn.cva.platform.domain.User;
import tn.cva.platform.dto.ResilienceNationalIndicatorsDto;
import tn.cva.platform.repository.ResilienceNationalIndicatorsRepository;
import tn.cva.platform.repository.UserRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Manages manually-submitted national resilience indicators (one row per
 * year, Tunisia mono-country). A submission for a year that already has a
 * row updates it in place (upsert on `year`) rather than creating a
 * duplicate, since the table has a unique constraint on `year`.
 */
@Service
@RequiredArgsConstructor
public class ResilienceNationalIndicatorsService {

    private final ResilienceNationalIndicatorsRepository repository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ResilienceNationalIndicatorsDto> findAll() {
        return repository.findAllByOrderByYearDesc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public ResilienceNationalIndicatorsDto submit(ResilienceNationalIndicatorsDto dto, String submitterEmail) {
        ResilienceNationalIndicators entity = repository.findByYear(dto.getYear())
                .orElseGet(ResilienceNationalIndicators::new);

        entity.setYear(dto.getYear());
        entity.setWaterScore(dto.getWaterScore());
        entity.setFoodScore(dto.getFoodScore());
        entity.setHealthScore(dto.getHealthScore());
        entity.setEcosystemsScore(dto.getEcosystemsScore());
        entity.setHabitatScore(dto.getHabitatScore());
        entity.setInfrastructureScore(dto.getInfrastructureScore());
        entity.setGainScore(dto.getGainScore());
        entity.setReadinessScore(dto.getReadinessScore());
        entity.setSubmittedAt(LocalDateTime.now());

        userRepository.findByEmail(submitterEmail).ifPresent(entity::setSubmittedBy);

        return toDto(repository.save(entity));
    }

    private ResilienceNationalIndicatorsDto toDto(ResilienceNationalIndicators entity) {
        User submittedBy = entity.getSubmittedBy();
        return new ResilienceNationalIndicatorsDto(
                entity.getId(),
                entity.getYear(),
                entity.getWaterScore(),
                entity.getFoodScore(),
                entity.getHealthScore(),
                entity.getEcosystemsScore(),
                entity.getHabitatScore(),
                entity.getInfrastructureScore(),
                entity.getGainScore(),
                entity.getReadinessScore(),
                submittedBy != null ? submittedBy.getId() : null,
                submittedBy != null ? submittedBy.getFullName() : null,
                entity.getSubmittedAt()
        );
    }
}
