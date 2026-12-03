package tn.cva.platform.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.UserRole;

import java.util.List;
import java.util.Optional;


@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRole(UserRole role);

    List<User> findByActive(Boolean active);

    List<User> findByOrganizationId(Long organizationId);

    long countByRoleAndActiveTrue(UserRole role);

    List<User> findByRoleIn(List<UserRole> roles);

    Optional<User> findByIdAndDeletedAtIsNull(Long id);

    Optional<User> findByEmailAndDeletedAtIsNull(String email);

    Page<User> findAllByDeletedAtIsNull(Pageable pageable);

    long countByRoleAndActiveTrueAndDeletedAtIsNull(UserRole role);
}
