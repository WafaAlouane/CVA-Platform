-- V16 : Tables de tracking pour les workflows n8n
-- Additive-only : aucune table existante modifiee

CREATE TABLE IF NOT EXISTS n8n_workflow_log (
    id                BIGSERIAL PRIMARY KEY,
    workflow_type     VARCHAR(50)  NOT NULL,  -- 'VALIDATION_ESCALADE' | 'RAPPORT_PDF'
    entity_type       VARCHAR(50)  NOT NULL,  -- 'ACTIVITY_DATA' | 'CAMPAIGN'
    entity_id         BIGINT       NOT NULL,
    payload_sent      JSONB,
    http_status       INTEGER,
    response_body     TEXT,
    triggered_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    triggered_by      VARCHAR(255)           -- email de l'utilisateur declencheur
);

CREATE INDEX IF NOT EXISTS idx_n8n_log_entity ON n8n_workflow_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_n8n_log_type   ON n8n_workflow_log(workflow_type, triggered_at DESC);
