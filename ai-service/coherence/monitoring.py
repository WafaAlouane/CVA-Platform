"""Suivi (leger) de la fiabilite des modeles de coherence dans le temps.

Deux angles complementaires, volontairement simples plutot que
statistiquement sophistiques (test de Kolmogorov-Smirnov, etc.) qui
demanderaient de stocker en base l'historique complet des features de
production - hors scope pour ce projet :

1. Fraicheur du modele (staleness) : age du fichier .pkl depuis son dernier
   entrainement, et volume de donnees utilise pour l'entrainer. Un modele
   jamais reentraine depuis longtemps sur un flux de donnees qui continue de
   grossir est le symptome le plus frequent et le plus simple a detecter
   d'une derive : le modele "ne connait pas" les nouvelles donnees.

2. Taux d'anomalies observe vs. attendu : IsolationForest est entraine avec
   un taux de contamination cible (`isolation_forest_contamination`, 15% par
   defaut) - c'est l'hypothese "on attend ~15% d'anomalies dans les donnees
   normales". Si le taux REELLEMENT observe en production s'ecarte fortement
   de cette hypothese sur une fenetre glissante de requetes, c'est un signal
   indirect de derive (distribution des donnees de production differente de
   celle d'entrainement) meme sans acces aux vraies etiquettes.

Le compteur de la fenetre glissante est en memoire (pas persiste en base) :
il repart a zero a chaque redemarrage du service. C'est un choix assume pour
rester simple - une version future pourrait le stocker en base si un suivi
long terme devient necessaire.
"""
from collections import deque
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import joblib

from .config import settings

TEMPORAL_ARTIFACT_PATH = settings.model_dir / "temporal_anomaly.pkl"
DISTRIBUTION_ARTIFACT_PATH = settings.model_dir / "distribution_anomaly.pkl"


@dataclass
class ArtifactInfo:
    name: str
    exists: bool
    trained_at: Optional[str] = None
    age_days: Optional[float] = None
    n_training_samples: Optional[int] = None
    stale: bool = False


def _inspect_artifact(name: str, path: Path) -> ArtifactInfo:
    if not path.exists():
        return ArtifactInfo(name=name, exists=False, stale=True)

    try:
        artifacts = joblib.load(path)
    except Exception:
        return ArtifactInfo(name=name, exists=True, stale=True)

    trained_at_raw = artifacts.get("trained_at")
    n_samples = artifacts.get("n_training_samples")

    age_days: Optional[float] = None
    stale = trained_at_raw is None  # pas de metadonnee = artefact entraine avant ce suivi -> a rafraichir
    if trained_at_raw:
        trained_at = datetime.fromisoformat(trained_at_raw)
        age_days = (datetime.now(timezone.utc) - trained_at).total_seconds() / 86400
        stale = age_days > settings.model_staleness_days

    return ArtifactInfo(
        name=name,
        exists=True,
        trained_at=trained_at_raw,
        age_days=round(age_days, 1) if age_days is not None else None,
        n_training_samples=n_samples,
        stale=stale,
    )


def get_models_health() -> dict:
    temporal = _inspect_artifact("temporal_anomaly", TEMPORAL_ARTIFACT_PATH)
    distribution = _inspect_artifact("distribution_anomaly", DISTRIBUTION_ARTIFACT_PATH)
    return {
        "staleness_threshold_days": settings.model_staleness_days,
        "temporal_anomaly": temporal.__dict__,
        "distribution_anomaly": distribution.__dict__,
        "any_stale": temporal.stale or distribution.stale,
    }


class _AnomalyRateTracker:
    """Fenetre glissante en memoire des derniers resultats is_anomaly."""

    def __init__(self, window_size: int) -> None:
        self._window: deque[bool] = deque(maxlen=window_size)

    def record(self, is_anomaly: bool) -> None:
        self._window.append(is_anomaly)

    def snapshot(self) -> dict:
        n = len(self._window)
        observed_rate = (sum(self._window) / n) if n else None
        expected_rate = settings.isolation_forest_contamination

        drift_suspected = False
        if observed_rate is not None and n >= 30:  # pas de conclusion sur un echantillon trop petit
            # Ecart de plus du double (ou moins de la moitie) du taux attendu.
            drift_suspected = observed_rate > 2 * expected_rate or observed_rate < 0.5 * expected_rate

        return {
            "window_size": settings.drift_monitoring_window_size,
            "n_observations": n,
            "observed_anomaly_rate": round(observed_rate, 4) if observed_rate is not None else None,
            "expected_anomaly_rate": expected_rate,
            "drift_suspected": drift_suspected,
            "note": "Fenetre en memoire, reinitialisee au redemarrage du service.",
        }


anomaly_rate_tracker = _AnomalyRateTracker(settings.drift_monitoring_window_size)
