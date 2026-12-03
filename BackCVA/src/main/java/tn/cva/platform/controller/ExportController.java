package tn.cva.platform.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import tn.cva.platform.service.ExportService;

import java.io.IOException;

@RestController
@RequestMapping("/api/export")
@RequiredArgsConstructor
@CrossOrigin(origins = {"http://localhost:4200", "http://localhost:4201"})
public class ExportController {

    private final ExportService exportService;

    @GetMapping("/activity-data/csv")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam(required = false) Long campaignId,
            Authentication authentication) {
        try {
            byte[] csv = exportService.exportCsv(authentication.getName(), campaignId);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"cva-data.csv\"")
                    .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                    .body(csv);
        } catch (IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/activity-data/pdf")
    @PreAuthorize("hasAnyRole('SUPERADMIN','PFN','PFS','ACTOR_A','ACTOR_B','ACTOR_C')")
    public ResponseEntity<byte[]> exportPdf(
            @RequestParam(required = false) Long campaignId,
            Authentication authentication) {
        try {
            byte[] pdf = exportService.exportPdf(authentication.getName(), campaignId);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"rapport-cva.pdf\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdf);
        } catch (IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
