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
 * Technology entity represents a specific technology used within an ActivitySector.
 * Used for L3 (third level) ventilation in the activity data breakdown.
 * 
 * Example: Solar PV technology within the Energy sector.
 */
@Entity
@Table(name = "technologies", indexes = {
    @Index(name = "idx_technology_activity_sector", columnList = "activity_sector_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Technology {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    /**
     * The activity sector this technology belongs to.
     * Technologies are grouped by activity sector for L3 ventilation.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_sector_id")
    private ActivitySector activitySector;

    @Column(columnDefinition = "TEXT")
    private String description;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
