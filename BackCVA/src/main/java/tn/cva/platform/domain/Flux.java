package tn.cva.platform.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * Flux entity representing an energy or emission flow.
 * 
 * Each Flux must be classified under an IPCC sector for regulatory reporting.
 * The IPCC sector determines which category this flow falls under for UNFCCC BTR submissions.
 * 
 * <p>Ventilation requirements:</p>
 * <ul>
 *   <li>L1 (requiresL1): Territorial breakdown (COUNTRY → REGION → COMMUNE)</li>
 *   <li>L2 (requiresL2): Economic sector breakdown using ActivitySector</li>
 *   <li>L3 (requiresL3): Technology breakdown</li>
 *   <li>L4 (requiresL4): Installation/site breakdown (future)</li>
 * </ul>
 * 
 * @see IpccSector for regulatory classification
 * @see VentilationLine for data allocations
 */
@Entity
@Table(name = "flux", indexes = {
    @Index(name = "idx_flux_code", columnList = "code"),
    @Index(name = "idx_flux_ipcc_sector", columnList = "ipcc_sector_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Flux {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 50)
    private String unit;

    @Column(columnDefinition = "TEXT")
    private String description;

    /**
     * IPCC sector classification for regulatory reporting.
     * This determines which UNFCCC category this flux belongs to.
     * Required for all flux entities - NOT NULL.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ipcc_sector_id", nullable = false)
    private IpccSector ipccSector;

    /**
     * Whether territorial breakdown (L1) is required for this flux.
     * When true, ActivityData must have VentilationLines with dimension=TERRITORY
     * that sum to valueL0 within tolerance.
     */
    @Column(name = "requires_l1", nullable = false)
    private boolean requiresL1 = false;

    /**
     * Whether economic sector breakdown (L2) is required for this flux.
     * When true, ActivityData must have VentilationLines with dimension=SECTOR
     * that sum to valueL0 within tolerance.
     */
    @Column(name = "requires_l2", nullable = false)
    private boolean requiresL2 = false;

    /**
     * Whether technology breakdown (L3) is required for this flux.
     * When true, ActivityData must have VentilationLines with dimension=TECHNOLOGY
     * that sum to valueL0 within tolerance.
     */
    @Column(name = "requires_l3", nullable = false)
    private boolean requiresL3 = false;

    /**
     * Whether installation/site breakdown (L4) is required for this flux.
     * Reserved for future use when Site/Installation entity is implemented.
     */
    @Column(name = "requires_l4", nullable = false)
    private boolean requiresL4 = false;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
