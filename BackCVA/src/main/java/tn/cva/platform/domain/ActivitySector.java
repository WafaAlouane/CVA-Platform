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
 * ActivitySector entity representing economic/usage sectors for L2 ventilation allocation.
 * 
 * <p>Activity sectors are used for distributing energy consumption across economic usage categories
 * in the L2 ventilation level. This is different from IPCC sectors which define the regulatory
 * inventory structure.</p>
 * 
 * <p>Default activity sectors:</p>
 * <ul>
 *   <li>INDUSTRY - Industrie (Industrial consumption)</li>
 *   <li>TRANSPORT - Transport (All transport modes)</li>
 *   <li>BUILDINGS - Bâtiment (Residential and commercial buildings)</li>
 *   <li>AGRICULTURE - Agriculture (Agricultural sector energy use)</li>
 *   <li>WASTE - Déchets (Waste management activities)</li>
 * </ul>
 * 
 * <p>IMPORTANT: This entity is separate from IpccSector which is used for regulatory 
 * inventory structure (UNFCCC compliance). ActivitySector is used in VentilationLine when
 * dimension = SECTOR for L2 allocation.</p>
 * 
 * @see IpccSector for regulatory inventory classification
 * @see VentilationLine for how activity sectors are used in L2 ventilation
 */
@Entity
@Table(name = "activity_sectors", indexes = {
    @Index(name = "idx_activity_sector_code", columnList = "code")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class ActivitySector {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Unique code identifying this activity sector.
     * Examples: INDUSTRY, TRANSPORT, BUILDINGS, AGRICULTURE, WASTE
     */
    @Column(nullable = false, unique = true, length = 50)
    private String code;

    /**
     * Human-readable name of the sector.
     */
    @Column(nullable = false, length = 100)
    private String name;

    /**
     * Detailed description of what activities this sector covers.
     */
    @Column(columnDefinition = "TEXT")
    private String description;

    /**
     * Whether this sector is active and available for selection.
     */
    @Column(nullable = false)
    private boolean active = true;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
