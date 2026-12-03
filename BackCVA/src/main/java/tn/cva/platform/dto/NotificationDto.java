package tn.cva.platform.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class NotificationDto {
    private Long id;
    private String title;
    private String message;
    private String type;
    private Boolean read;
    private String entityType;
    private Long entityId;
    private LocalDateTime createdAt;
}
