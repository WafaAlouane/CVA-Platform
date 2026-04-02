package tn.cva.platform.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.cva.platform.domain.InstallationBilanLine;

import java.util.List;

@Repository
public interface InstallationBilanLineRepository extends JpaRepository<InstallationBilanLine, Long> {
    List<InstallationBilanLine> findByActivityDataId(Long activityDataId);
    void deleteByActivityDataId(Long activityDataId);
}
