package tn.cva.platform.domain;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import tn.cva.platform.domain.enums.UserRole;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false, length = 100)
    private String firstName;

    @Column(nullable = false, length = 100)
    private String lastName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role = UserRole.ACTOR_A;

    @Column(nullable = false)
    private Boolean active = true;

    /**
     * Force l'utilisateur à changer son mot de passe temporaire à la prochaine connexion.
     */
    @Column(nullable = false)
    private Boolean mustChangePassword = true;

    @Column(length = 20)
    private String phone;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    private Organization organization;

    /**
     * User's country - determines which territories they can see.
     * All territory queries are filtered by this country.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "country_id")
    private Territory country;

    /**
     * IPCC sector assigned to this user (PFS role only).
     * A PFS can only view ActivityData whose Flux belongs to this sector.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ipcc_sector_id")
    private IpccSector ipccSector;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    /**
     * Date de suppression logique. NULL = utilisateur actif/non supprimé.
     */
    private LocalDateTime deletedAt;

    @Transient
    public String getFullName() {
        return firstName + " " + lastName;
    }
}
