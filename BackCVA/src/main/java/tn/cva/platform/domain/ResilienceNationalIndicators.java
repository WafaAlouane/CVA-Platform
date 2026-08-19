package tn.cva.platform.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * One row per year of manually-submitted national resilience indicators for
 * Tunisia, entered by PFN/SUPERADMIN as a complement to the historical
 * ND-GAIN academic dataset used to train the ai-service LSTM.
 */
@Entity
@Table(name = "resilience_national_indicators")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ResilienceNationalIndicators {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Integer year;

    @Column(name = "water_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal waterScore;

    @Column(name = "food_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal foodScore;

    @Column(name = "health_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal healthScore;

    @Column(name = "ecosystems_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal ecosystemsScore;

    @Column(name = "habitat_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal habitatScore;

    @Column(name = "infrastructure_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal infrastructureScore;

    @Column(name = "gain_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal gainScore;

    @Column(name = "readiness_score", nullable = false, precision = 5, scale = 4)
    private BigDecimal readinessScore;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "submitted_by")
    private User submittedBy;

    @Column(name = "submitted_at", nullable = false)
    private LocalDateTime submittedAt;
}
