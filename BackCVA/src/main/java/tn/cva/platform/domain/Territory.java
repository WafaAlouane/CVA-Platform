package tn.cva.platform.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import tn.cva.platform.domain.enums.TerritoryType;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Unified territorial entity representing countries, regions, and communes.
 * Territories are NOT manually created by users - they are seeded from official CSV data.
 * Territories are filtered based on user's country.
 */
@Entity
@Table(name = "territories", indexes = {
    @Index(name = "idx_territory_code", columnList = "code"),
    @Index(name = "idx_territory_type", columnList = "type"),
    @Index(name = "idx_territory_parent", columnList = "parent_id")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Territory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 255)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TerritoryType type;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Territory parent;

    @OneToMany(mappedBy = "parent", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Territory> children = new ArrayList<>();

    // Geographic data from CSV
    @Column(name = "superficie")
    private Double superficie;

    @Column(name = "population")
    private Integer population;

    @Column(name = "nb_communes")
    private Integer nbCommunes;

    @Column(columnDefinition = "TEXT")
    private String description;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Get the root country of this territory
     */
    @Transient
    public Territory getCountry() {
        if (this.type == TerritoryType.COUNTRY) {
            return this;
        }
        Territory current = this.parent;
        while (current != null && current.getType() != TerritoryType.COUNTRY) {
            current = current.getParent();
        }
        return current;
    }
}
