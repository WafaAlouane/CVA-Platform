from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ai_db_host: str = "db"
    ai_db_port: int = 5432
    ai_db_name: str = "cva_platform"
    ai_db_user: str = "ai_service_ro"
    ai_db_password: str = ""

    model_dir: Path = Path(__file__).resolve().parent / "models"

    # Seuils d'entrainement / decision (modifiables via .env)
    min_years_for_flux_model: int = 5
    min_samples_for_sector_fallback: int = 5
    distribution_min_samples_per_combo: int = 2

    temporal_anomaly_std_range_multiplier: float = 1.5
    distribution_anomaly_std_multiplier: float = 2.0
    distribution_min_deviation_pct: float = 10.0
    isolation_forest_contamination: float = 0.15

    # Suivi de derive du modele (monitoring) : au-dela de ce nombre de jours
    # depuis le dernier entrainement, le modele est signale "a rafraichir"
    # (pas une erreur bloquante, juste une alerte informative).
    model_staleness_days: int = 90
    # Taille de la fenetre glissante (nombre de derniers /coherence/check)
    # utilisee pour calculer le taux d'anomalies observe en production et le
    # comparer au taux attendu (isolation_forest_contamination). Reinitialisee
    # a chaque redemarrage du service (compteur en memoire, pas persistant).
    drift_monitoring_window_size: int = 200

    model_config = SettingsConfigDict(env_file=".env", extra="ignore", protected_namespaces=())

    @property
    def database_url(self) -> str:
        return (
            f"postgresql+psycopg2://{self.ai_db_user}:{self.ai_db_password}"
            f"@{self.ai_db_host}:{self.ai_db_port}/{self.ai_db_name}"
        )


settings = Settings()
