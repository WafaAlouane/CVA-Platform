package tn.cva.platform.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import tn.cva.platform.domain.enums.DataMethod;
import tn.cva.platform.domain.enums.DataStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "activity_data")
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class ActivityData {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campaign_id", nullable = false)
    private Campaign campaign;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "flux_id", nullable = false)
    private Flux flux;

    @Column(name = "value_l0", nullable = false, precision = 20, scale = 2)
    private BigDecimal valueL0;  // National total

    @Column(nullable = false, length = 50)
    private String unit;

    /** Méthode de collecte (Production, Importation, Exportation...) */
    @Enumerated(EnumType.STRING)
    @Column(length = 50)
    private DataMethod method;

    /** Description libre de la donnée saisie */
    @Column(columnDefinition = "TEXT")
    private String description;

    /** Source documentaire de référence */
    @Column(columnDefinition = "TEXT")
    private String source;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DataStatus status = DataStatus.DRAFT;

    @Column(columnDefinition = "TEXT")
    private String comment;

    @OneToMany(mappedBy = "activityData", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<VentilationLine> ventilations = new ArrayList<>();

    @OneToMany(mappedBy = "activityData", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<InstallationBilanLine> installationBilan = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id")
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "validated_by_id")
    private User validatedBy;

    @Column
    private LocalDateTime validatedAt;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Get L1 ventilations (territorial)
     */
    @Transient
    public List<VentilationLine> getL1Ventilations() {
        return ventilations.stream()
                .filter(v -> v.getDimension() == tn.cva.platform.domain.enums.VentilationDimension.TERRITORY)
                .toList();
    }

    /**
     * Get L2 ventilations (sectoral)
     */
    @Transient
    public List<VentilationLine> getL2Ventilations() {
        return ventilations.stream()
                .filter(v -> v.getDimension() == tn.cva.platform.domain.enums.VentilationDimension.SECTOR)
                .toList();
    }

    /**
     * Get L3 ventilations (technological)
     */
    @Transient
    public List<VentilationLine> getL3Ventilations() {
        return ventilations.stream()
                .filter(v -> v.getDimension() == tn.cva.platform.domain.enums.VentilationDimension.TECHNOLOGY)
                .toList();
    }
}
