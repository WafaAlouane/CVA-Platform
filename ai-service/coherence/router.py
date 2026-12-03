import logging

from fastapi import APIRouter, HTTPException

from . import data_loader, model_service, monitoring
from .schemas import (
    CoherenceCheckRequest,
    CoherenceCheckResponse,
    DistributionAnomalyResult,
    TemporalAnomalyResult,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/coherence", tags=["coherence"])


@router.post("/check", response_model=CoherenceCheckResponse)
def check_coherence(payload: CoherenceCheckRequest) -> CoherenceCheckResponse:
    activity_data = data_loader.fetch_activity_data(payload.activity_data_id)
    if activity_data is None:
        raise HTTPException(status_code=404, detail="activity_data introuvable")

    try:
        temporal = model_service.check_temporal_anomaly(
            flux_id=activity_data["flux_id"],
            ipcc_sector_id=activity_data["ipcc_sector_id"],
            value_l0=float(activity_data["value_l0"]),
        )
    except Exception:
        logger.exception(
            "Erreur inattendue lors du controle temporel (activity_data_id=%s)",
            payload.activity_data_id,
        )
        temporal = TemporalAnomalyResult(
            is_anomaly=False, score=None, expected_value=None, expected_range=None, confidence="LOW"
        )

    try:
        sector_lines_df = data_loader.fetch_sector_ventilations_for_activity(payload.activity_data_id)
        distribution = model_service.check_distribution_anomaly(
            activity_data["flux_id"], sector_lines_df.to_dict("records")
        )
    except Exception:
        logger.exception(
            "Erreur inattendue lors du controle de repartition (activity_data_id=%s)",
            payload.activity_data_id,
        )
        distribution = DistributionAnomalyResult(is_anomaly=False, details=[])

    # Alimente le suivi de derive (taux d'anomalies observe vs attendu) - ne
    # doit jamais faire echouer la reponse si ca plante pour une raison
    # quelconque.
    try:
        monitoring.anomaly_rate_tracker.record(temporal.is_anomaly or distribution.is_anomaly)
    except Exception:
        logger.exception("Erreur inattendue lors de l'enregistrement du suivi de derive")

    return CoherenceCheckResponse(
        activity_data_id=payload.activity_data_id,
        temporal_anomaly=temporal,
        distribution_anomaly=distribution,
        message=_build_message(temporal, distribution),
    )


@router.get("/monitoring")
def get_monitoring() -> dict:
    """Suivi de derive des modeles : fraicheur des artefacts entraines +
    taux d'anomalies observe en production vs. taux attendu a l'entrainement.
    Usage : tableau de bord admin / verification periodique, pas appele par
    le flux de saisie normal.
    """
    return {
        "models_health": monitoring.get_models_health(),
        "anomaly_rate": monitoring.anomaly_rate_tracker.snapshot(),
    }


def _build_message(temporal: TemporalAnomalyResult, distribution: DistributionAnomalyResult) -> str:
    if temporal.confidence == "LOW" and not distribution.details:
        return "Historique insuffisant pour une analyse fiable - aucune anomalie detectee par defaut."

    parts = []
    if temporal.is_anomaly:
        parts.append("valeur L0 atypique par rapport a l'historique")
    if distribution.is_anomaly:
        parts.append("repartition sectorielle (L2) inhabituelle")

    if not parts:
        return "Aucune anomalie detectee."
    return "Anomalie potentielle : " + " ; ".join(parts) + "."
