-- Additive only: creates a new table, does not alter any existing schema.
-- One row per year of manually-submitted national resilience indicators for
-- Tunisia (mono-country, consistent with the rest of CVA).
CREATE TABLE resilience_national_indicators (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    year                 INTEGER       NOT NULL,
    water_score          NUMERIC(5,4)  NOT NULL,
    food_score           NUMERIC(5,4)  NOT NULL,
    health_score         NUMERIC(5,4)  NOT NULL,
    ecosystems_score     NUMERIC(5,4)  NOT NULL,
    habitat_score        NUMERIC(5,4)  NOT NULL,
    infrastructure_score NUMERIC(5,4)  NOT NULL,
    gain_score           NUMERIC(5,4)  NOT NULL,
    readiness_score      NUMERIC(5,4)  NOT NULL,
    submitted_by         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    submitted_at         TIMESTAMP     NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_resilience_national_indicators_year UNIQUE (year)
);

CREATE INDEX idx_resilience_national_indicators_year
    ON resilience_national_indicators(year DESC);

COMMENT ON TABLE resilience_national_indicators IS
    'Valeurs nationales de resilience (ND-GAIN-like) saisies manuellement par annee, en complement des donnees academiques ND-GAIN historiques.';
