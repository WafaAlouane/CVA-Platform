package tn.cva.platform.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import tn.cva.platform.domain.enums.VentilationDimension;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * VentilationLine represents a single allocation in L1/L2/L3 ventilation.
 * 
 * <p>Ventilation dimensions:</p>
 * <ul>
 *   <li>L1 (TERRITORY): Regional allocation using Territory</li>
 *   <li>L2 (SECTOR): Economic/usage allocation using ActivitySector (NOT IpccSector)</li>
 *   <li>L3 (TECHNOLOGY): Technology-based allocation using Technology</li>
 * </ul>
 * 
 * <p>IMPORTANT: For L2 ventilation (dimension=SECTOR), use ActivitySector which represents
 * economic usage categories. Do NOT use IpccSector which is for regulatory inventory structure.</p>
 */
@Entity
@Table(name = "ventilation_lines", 
       uniqueConstraints = {
           @UniqueConstraint(columnNames = {"activity_data_id", "dimension", "territory_id"}),
           @UniqueConstraint(columnNames = {"activity_data_id", "dimension", "activity_sector_id"}),
           @UniqueConstraint(columnNames = {"activity_data_id", "dimension", "technology_id"})
       },
       indexes = {
           @Index(name = "idx_ventilation_activity_data", columnList = "activity_data_id"),
           @Index(name = "idx_ventilation_dimension", columnList = "dimension"),
           @Index(name = "idx_ventilation_activity_sector", columnList = "activity_sector_id")
       })
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class VentilationLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_data_id", nullable = false)
    private ActivityData activityData;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VentilationDimension dimension;

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal value;

    @Column(precision = 5, scale = 2)
    private BigDecimal percentage;

    // Polymorphic references (only ONE should be set based on dimension)
    
    /**
     * Territory reference for L1 (TERRITORY) dimension.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "territory_id")
    private Territory territory;

    /**
     * ActivitySector reference for L2 (SECTOR) dimension.
     * Use ActivitySector for economic/usage allocation, NOT IpccSector.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_sector_id")
    private ActivitySector activitySector;

    /**
     * Technology reference for L3 (TECHNOLOGY) dimension.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "technology_id")
    private Technology technology;

    @Column(columnDefinition = "TEXT")
    private String comment;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Get the reference name based on dimension
     */
    @Transient
    public String getReferenceName() {
        return switch (dimension) {
            case TERRITORY -> territory != null ? territory.getName() : null;
            case SECTOR -> activitySector != null ? activitySector.getName() : null;
            case TECHNOLOGY -> technology != null ? technology.getName() : null;
        };
    }

    /**
     * Get the reference code based on dimension
     */
    @Transient
    public String getReferenceCode() {
        return switch (dimension) {
            case TERRITORY -> territory != null ? territory.getCode() : null;
            case SECTOR -> activitySector != null ? activitySector.getCode() : null;
            case TECHNOLOGY -> technology != null ? technology.getCode() : null;
        };
    }
}
