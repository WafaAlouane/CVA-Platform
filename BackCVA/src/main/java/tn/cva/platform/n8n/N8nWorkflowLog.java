package tn.cva.platform.n8n;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "n8n_workflow_log")
public class N8nWorkflowLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "workflow_type", nullable = false, length = 50)
    private String workflowType;

    @Column(name = "entity_type", nullable = false, length = 50)
    private String entityType;

    @Column(name = "entity_id", nullable = false)
    private Long entityId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "payload_sent", columnDefinition = "jsonb")
    private String payloadSent;

    @Column(name = "http_status")
    private Integer httpStatus;

    @Column(name = "response_body")
    private String responseBody;

    @Column(name = "triggered_at", nullable = false, updatable = false)
    private LocalDateTime triggeredAt = LocalDateTime.now();

    @Column(name = "triggered_by", length = 255)
    private String triggeredBy;

    public Long getId() { return id; }
    public String getWorkflowType() { return workflowType; }
    public void setWorkflowType(String v) { this.workflowType = v; }
    public String getEntityType() { return entityType; }
    public void setEntityType(String v) { this.entityType = v; }
    public Long getEntityId() { return entityId; }
    public void setEntityId(Long v) { this.entityId = v; }
    public String getPayloadSent() { return payloadSent; }
    public void setPayloadSent(String v) { this.payloadSent = v; }
    public Integer getHttpStatus() { return httpStatus; }
    public void setHttpStatus(Integer v) { this.httpStatus = v; }
    public String getResponseBody() { return responseBody; }
    public void setResponseBody(String v) { this.responseBody = v; }
    public LocalDateTime getTriggeredAt() { return triggeredAt; }
    public String getTriggeredBy() { return triggeredBy; }
    public void setTriggeredBy(String v) { this.triggeredBy = v; }
}
