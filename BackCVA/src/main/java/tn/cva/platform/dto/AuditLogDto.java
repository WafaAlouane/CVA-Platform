package tn.cva.platform.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AuditLogDto {
    private Long id;
    private String entityType;
    private Long entityId;
    private String action;
    private String oldValue;
    private String newValue;
    private Long userId;
    private String userName;
    private String userEmail;
    private String ipAddress;
    private LocalDateTime createdAt;
}
