package tn.cva.platform.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.domain.User;
import tn.cva.platform.domain.enums.CampaignStatus;
import tn.cva.platform.dto.CampaignDto;
import tn.cva.platform.repository.UserRepository;
import tn.cva.platform.service.CampaignService;

import java.util.List;

@RestController
@RequestMapping("/api/campaigns")
@RequiredArgsConstructor
public class CampaignController {

    private final CampaignService campaignService;
    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<List<CampaignDto>> findAll() {
        return ResponseEntity.ok(campaignService.findAll());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<CampaignDto> findById(@PathVariable Long id) {
        return ResponseEntity.ok(campaignService.findById(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<CampaignDto> create(@Valid @RequestBody CampaignDto dto, Authentication authentication) {
        Long userId = getUserIdFromAuthentication(authentication);
        CampaignDto created = campaignService.create(dto, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<CampaignDto> update(@PathVariable Long id, @Valid @RequestBody CampaignDto dto) {
        CampaignDto updated = campaignService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN')")
    public ResponseEntity<CampaignDto> updateStatus(@PathVariable Long id, @RequestParam CampaignStatus status) {
        CampaignDto updated = campaignService.updateStatus(id, status);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('SUPERADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        campaignService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private Long getUserIdFromAuthentication(Authentication authentication) {
        if (authentication != null && authentication.isAuthenticated()) {
            String email = authentication.getName();
            return userRepository.findByEmail(email)
                    .map(User::getId)
                    .orElse(null);
        }
        return null;
    }
}
