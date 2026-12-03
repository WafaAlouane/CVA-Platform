"""Inference: charge les artefacts entraines offline (model_trainer.py) et
calcule les deux angles d'analyse. Ne leve jamais d'exception bloquante vers
l'appelant : en cas d'artefact manquant ou de donnees insuffisantes, retourne
un resultat en confidence LOW plutot qu'une erreur.
"""
import logging
from pathlib import Path
from typing import Iterable

import joblib
import numpy as np

from .config import settings
from .schemas import DistributionAnomalyResult, DistributionDetail, TemporalAnomalyResult

logger = logging.getLogger(__name__)

TEMPORAL_ARTIFACT_PATH = settings.model_dir / "temporal_anomaly.pkl"
DISTRIBUTION_ARTIFACT_PATH = settings.model_dir / "distribution_anomaly.pkl"

_LOW_CONFIDENCE_RESULT = TemporalAnomalyResult(
    is_anomaly=False,
    score=None,
    expected_value=None,
    expected_range=None,
    confidence="LOW",
)


class ModelNotTrainedError(Exception):
    pass


def _load_artifact(path: Path) -> dict:
    if not path.exists():
        raise ModelNotTrainedError(f"Artefact introuvable: {path} - lancer 'python -m coherence.model_trainer'")
    return joblib.load(path)


def check_temporal_anomaly(flux_id: int, ipcc_sector_id: int, value_l0: float) -> TemporalAnomalyResult:
    try:
        artifacts = _load_artifact(TEMPORAL_ARTIFACT_PATH)
    except ModelNotTrainedError as exc:
        logger.warning(str(exc))
        return _LOW_CONFIDENCE_RESULT

    flux_stats = artifacts["flux_stats"].get(flux_id)
    if flux_stats is None:
        return _LOW_CONFIDENCE_RESULT

    flux_models = artifacts["flux_models"]
    sector_models = artifacts["sector_models"]

    mean = flux_stats["mean"]
    std = flux_stats["std"] or 0.0
    last_value = flux_stats.get("last_value")
    pct_change = (value_l0 - last_value) / last_value if last_value else 0.0
    sector_mean = artifacts["sector_means"].get(ipcc_sector_id, mean) or mean
    sector_relative = value_l0 / sector_mean if sector_mean else 1.0

    features = np.array([[value_l0, pct_change, sector_relative]])

    if flux_id in flux_models:
        pipeline = flux_models[flux_id]
        confidence = "HIGH"
    elif ipcc_sector_id in sector_models:
        pipeline = sector_models[ipcc_sector_id]
        confidence = "MEDIUM"
    else:
        expected_value = round(mean, 2) if flux_stats["n_years"] > 0 else None
        return TemporalAnomalyResult(
            is_anomaly=False,
            score=None,
            expected_value=expected_value,
            expected_range=None,
            confidence="LOW",
        )

    raw_score = float(pipeline.decision_function(features)[0])
    is_anomaly = bool(pipeline.predict(features)[0] == -1)

    expected_range = None
    if std:
        lo = max(0.0, mean - settings.temporal_anomaly_std_range_multiplier * std)
        hi = mean + settings.temporal_anomaly_std_range_multiplier * std
        expected_range = (round(lo, 2), round(hi, 2))

    return TemporalAnomalyResult(
        is_anomaly=is_anomaly,
        score=round(raw_score, 4),
        expected_value=round(mean, 2),
        expected_range=expected_range,
        confidence=confidence,
    )


def check_distribution_anomaly(flux_id: int, sector_lines: Iterable[dict]) -> DistributionAnomalyResult:
    sector_lines = list(sector_lines)
    if not sector_lines:
        return DistributionAnomalyResult(is_anomaly=False, details=[])

    try:
        artifacts = _load_artifact(DISTRIBUTION_ARTIFACT_PATH)
    except ModelNotTrainedError as exc:
        logger.warning(str(exc))
        return DistributionAnomalyResult(is_anomaly=False, details=[])

    model = artifacts.get("model")
    if model is None:
        return DistributionAnomalyResult(is_anomaly=False, details=[])

    combo_sample_counts = artifacts.get("combo_sample_counts", {})
    details: list[DistributionDetail] = []
    any_anomaly = False

    for line in sector_lines:
        activity_sector_id = int(line["activity_sector_id"])
        code = line["activity_sector_code"]
        declared_pct = float(line["percentage"]) if line["percentage"] is not None else 0.0

        x = np.array([[flux_id, activity_sector_id]])
        tree_preds = np.array([tree.predict(x)[0] for tree in model.estimators_])
        expected_pct = float(tree_preds.mean())
        tree_std = float(tree_preds.std())
        deviation = declared_pct - expected_pct

        n_samples = combo_sample_counts.get((flux_id, activity_sector_id), 0)
        threshold = max(settings.distribution_min_deviation_pct, settings.distribution_anomaly_std_multiplier * tree_std)
        is_anomaly = n_samples >= settings.distribution_min_samples_per_combo and abs(deviation) > threshold

        details.append(
            DistributionDetail(
                activity_sector_code=code,
                declared_pct=round(declared_pct, 2),
                expected_pct=round(expected_pct, 2),
                deviation=round(deviation, 2),
            )
        )
        any_anomaly = any_anomaly or is_anomaly

    return DistributionAnomalyResult(is_anomaly=any_anomaly, details=details)
