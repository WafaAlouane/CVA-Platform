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
 * IPCC/GIEC Sector entity representing the regulatory inventory structure for BTR/UNFCCC compliance.
 * 
 * <p>The 5 official IPCC sectors are:</p>
 * <ul>
 *   <li>1 - Energy: Fuel combustion, fugitive emissions from fuels</li>
 *   <li>2 - Industrial Processes and Product Use (IPPU): Non-energy emissions from industrial processes</li>
 *   <li>3 - Agriculture: Emissions from agricultural activities</li>
 *   <li>4 - Land Use, Land-Use Change and Forestry (LULUCF): Carbon stock changes</li>
 *   <li>5 - Waste: Emissions from waste disposal and treatment</li>
 * </ul>
 * 
 * <p>IMPORTANT: This entity is separate from ActivitySector which is used for economic/usage 
 * allocation (L2 ventilation). IpccSector is used for regulatory inventory classification of Flux entities.</p>
 * 
 * @see ActivitySector for L2 ventilation sectors
 * @see Flux for how IPCC sectors are associated with energy flows
 */
@Entity
@Table(name = "ipcc_sectors", indexes = {
    @Index(name = "idx_ipcc_sector_code", columnList = "code")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class IpccSector {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Official IPCC sector code (1-5).
     * Must be unique.
     */
    @Column(nullable = false, unique = true, length = 10)
    private String code;

    /**
     * Official IPCC sector name in English.
     * Examples: Energy, IPPU, Agriculture, LULUCF, Waste
     */
    @Column(nullable = false, length = 100)
    private String name;

    /**
     * French translation of the sector name.
     */
    @Column(name = "name_fr", length = 100)
    private String nameFr;

    /**
     * Detailed description of what this sector covers.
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
