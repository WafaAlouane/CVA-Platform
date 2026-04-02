package tn.cva.platform.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import tn.cva.platform.domain.enums.PosteL4;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * InstallationBilanLine represents a single L4 line (installation/site breakdown).
 */
@Entity
@Table(name = "installation_bilan_lines",
       indexes = {
           @Index(name = "idx_install_bilan_activity_data", columnList = "activity_data_id"),
           @Index(name = "idx_install_bilan_poste", columnList = "poste")
       })
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class InstallationBilanLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "activity_data_id", nullable = false)
    private ActivityData activityData;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PosteL4 poste;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "flux_id", nullable = false)
    private Flux flux;

    @Column(nullable = false, length = 50)
    private String unit;

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal quantity;

    @Column(columnDefinition = "TEXT")
    private String comment;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}
