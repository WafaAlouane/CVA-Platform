CREATE TABLE IF NOT EXISTS installation_bilan_lines (
    id BIGSERIAL PRIMARY KEY,
    activity_data_id BIGINT NOT NULL,
    poste VARCHAR(30) NOT NULL,
    flux_id BIGINT NOT NULL,
    unit VARCHAR(50) NOT NULL,
    quantity NUMERIC(20,2) NOT NULL,
    comment TEXT,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT fk_install_bilan_activity_data
        FOREIGN KEY (activity_data_id) REFERENCES activity_data(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_install_bilan_flux
        FOREIGN KEY (flux_id) REFERENCES flux(id)
);

CREATE INDEX IF NOT EXISTS idx_install_bilan_activity_data ON installation_bilan_lines(activity_data_id);
CREATE INDEX IF NOT EXISTS idx_install_bilan_poste ON installation_bilan_lines(poste);
