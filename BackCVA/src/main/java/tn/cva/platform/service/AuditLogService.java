package tn.cva.platform.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import tn.cva.platform.domain.AuditLog;
import tn.cva.platform.domain.User;
import tn.cva.platform.dto.AuditLogDto;
import tn.cva.platform.repository.AuditLogRepository;
import tn.cva.platform.repository.UserRepository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for audit logging.
 * Logs all significant actions including CREATE, UPDATE, DELETE, and STATUS_CHANGE.
 * Each audit log entry captures who did what, when, and from where (IP address).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    /**
     * Audit action types.
     */
    public static final String ACTION_CREATE = "CREATE";
    public static final String ACTION_UPDATE = "UPDATE";
    public static final String ACTION_DELETE = "DELETE";
    public static final String ACTION_STATUS_CHANGE = "STATUS_CHANGE";
    public static final String ACTION_SUBMIT = "SUBMIT";
    public static final String ACTION_VALIDATE = "VALIDATE";
    public static final String ACTION_REJECT = "REJECT";

    /**
     * Log an entity creation action.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logCreate(String entityType, Long entityId, Object newValue, Long userId) {
        log(entityType, entityId, ACTION_CREATE, null, newValue, userId);
    }

    /**
     * Log an entity update action.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logUpdate(String entityType, Long entityId, Object oldValue, Object newValue, Long userId) {
        log(entityType, entityId, ACTION_UPDATE, oldValue, newValue, userId);
    }

    /**
     * Log an entity deletion action.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logDelete(String entityType, Long entityId, Object oldValue, Long userId) {
        log(entityType, entityId, ACTION_DELETE, oldValue, null, userId);
    }

    /**
     * Log a status change action.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logStatusChange(String entityType, Long entityId, String oldStatus, String newStatus, Long userId) {
        String oldValue = String.format("{\"status\":\"%s\"}", oldStatus);
        String newValue = String.format("{\"status\":\"%s\"}", newStatus);
        AuditLog auditLog = new AuditLog();
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setAction(ACTION_STATUS_CHANGE);
        auditLog.setOldValue(oldValue);
        auditLog.setNewValue(newValue);
        auditLog.setUser(getUserById(userId));
        auditLog.setIpAddress(getClientIpAddress());
        auditLogRepository.save(auditLog);
        log.info("AUDIT: {} {} id={} status {} -> {} by user={}", 
                ACTION_STATUS_CHANGE, entityType, entityId, oldStatus, newStatus, userId);
    }

    /**
     * Log a submission action.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logSubmit(String entityType, Long entityId, Long userId) {
        AuditLog auditLog = new AuditLog();
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setAction(ACTION_SUBMIT);
        auditLog.setUser(getUserById(userId));
        auditLog.setIpAddress(getClientIpAddress());
        auditLogRepository.save(auditLog);
        log.info("AUDIT: {} {} id={} by user={}", ACTION_SUBMIT, entityType, entityId, userId);
    }

    /**
     * Log a validation action.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logValidation(String entityType, Long entityId, boolean approved, String comment, Long userId) {
        String action = approved ? ACTION_VALIDATE : ACTION_REJECT;
        String newValue = String.format("{\"approved\":%s,\"comment\":\"%s\"}", approved, comment != null ? comment : "");
        
        AuditLog auditLog = new AuditLog();
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setAction(action);
        auditLog.setNewValue(newValue);
        auditLog.setUser(getUserById(userId));
        auditLog.setIpAddress(getClientIpAddress());
        auditLogRepository.save(auditLog);
        log.info("AUDIT: {} {} id={} approved={} by user={}", action, entityType, entityId, approved, userId);
    }

    /**
     * Generic logging method.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String entityType, Long entityId, String action, Object oldValue, Object newValue, Long userId) {
        AuditLog auditLog = new AuditLog();
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setAction(action);
        auditLog.setOldValue(toJson(oldValue));
        auditLog.setNewValue(toJson(newValue));
        auditLog.setUser(getUserById(userId));
        auditLog.setIpAddress(getClientIpAddress());
        auditLogRepository.save(auditLog);
        log.info("AUDIT: {} {} id={} by user={}", action, entityType, entityId, userId);
    }

    @Transactional(readOnly = true)
    public Page<AuditLogDto> findAll(String entityType, String action, Pageable pageable) {
        Page<AuditLog> page;
        if (entityType != null && action != null) {
            page = auditLogRepository.findByEntityTypeAndAction(entityType, action, pageable);
        } else if (entityType != null) {
            page = auditLogRepository.findByEntityType(entityType, pageable);
        } else if (action != null) {
            page = auditLogRepository.findByAction(action, pageable);
        } else {
            page = auditLogRepository.findAll(pageable);
        }
        return page.map(this::toDto);
    }

    /**
     * Get audit logs for a specific entity.
     */
    @Transactional(readOnly = true)
    public List<AuditLogDto> findByEntity(String entityType, Long entityId) {
        return auditLogRepository.findByEntityTypeAndEntityId(entityType, entityId)
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    /**
     * Get audit logs by user.
     */
    @Transactional(readOnly = true)
    public List<AuditLogDto> findByUser(Long userId) {
        return auditLogRepository.findByUserId(userId)
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    /**
     * Get audit logs within a date range.
     */
    @Transactional(readOnly = true)
    public List<AuditLog> findByDateRange(LocalDateTime startDate, LocalDateTime endDate) {
        return auditLogRepository.findByDateRange(startDate, endDate);
    }

    private AuditLogDto toDto(AuditLog log) {
        AuditLogDto dto = new AuditLogDto();
        dto.setId(log.getId());
        dto.setEntityType(log.getEntityType());
        dto.setEntityId(log.getEntityId());
        dto.setAction(log.getAction());
        dto.setOldValue(log.getOldValue());
        dto.setNewValue(log.getNewValue());
        dto.setIpAddress(log.getIpAddress());
        dto.setCreatedAt(log.getCreatedAt());
        if (log.getUser() != null) {
            dto.setUserId(log.getUser().getId());
            dto.setUserName(log.getUser().getFullName());
            dto.setUserEmail(log.getUser().getEmail());
        }
        return dto;
    }

    private String toJson(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize value to JSON: {}", e.getMessage());
            return value.toString();
        }
    }

    private User getUserById(Long userId) {
        if (userId == null) {
            return null;
        }
        return userRepository.findById(userId).orElse(null);
    }

    private String getClientIpAddress() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes != null) {
                HttpServletRequest request = attributes.getRequest();
                String xForwardedFor = request.getHeader("X-Forwarded-For");
                if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
                    return xForwardedFor.split(",")[0].trim();
                }
                return request.getRemoteAddr();
            }
        } catch (Exception e) {
            log.debug("Could not get client IP address: {}", e.getMessage());
        }
        return null;
    }
}
