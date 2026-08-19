package tn.cva.platform.n8n;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface N8nWebhookRepository extends JpaRepository<N8nWorkflowLog, Long> {
}
