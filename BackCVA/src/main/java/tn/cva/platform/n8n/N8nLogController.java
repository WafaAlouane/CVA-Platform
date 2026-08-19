package tn.cva.platform.n8n;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/n8n/logs")
public class N8nLogController {

    private final N8nWebhookRepository repo;

    public N8nLogController(N8nWebhookRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<Page<N8nWorkflowLog>> getLogs(
            @PageableDefault(size = 20, sort = "triggeredAt") Pageable pageable
    ) {
        return ResponseEntity.ok(repo.findAll(pageable));
    }
}
