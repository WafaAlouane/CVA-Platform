"""Entrainement OFFLINE des modeles de controle de coherence.

Ne tourne jamais a la volee dans une requete HTTP. A relancer manuellement
(ou via un cron externe) apres chaque nouvelle campagne validee :

    python -m coherence.model_trainer
"""
import argparse
import logging
import os
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from . import data_loader
from .config import settings
from .data_loader import DEMO_SQLITE_ENV_VAR

DEFAULT_DEMO_SQLITE_PATH = Path(__file__).resolve().parent.parent / "scripts" / "demo_dataset.sqlite"

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

FEATURE_COLS = ["value_l0", "pct_change", "sector_relative"]


def _build_temporal_features(history: pd.DataFrame) -> pd.DataFrame:
    history = history.sort_values(["flux_id", "year"]).copy()
    history["pct_change"] = history.groupby("flux_id")["value_l0"].pct_change().fillna(0.0)

    sector_means = history.groupby("ipcc_sector_id")["value_l0"].mean()
    history["sector_mean"] = history["ipcc_sector_id"].map(sector_means)
    history["sector_relative"] = history["value_l0"] / history["sector_mean"].replace(0, np.nan)
    history["sector_relative"] = history["sector_relative"].fillna(1.0)
    return history


def _make_pipeline() -> Pipeline:
    return Pipeline(
        [
            ("scaler", StandardScaler()),
            (
                "iforest",
                IsolationForest(
                    contamination=settings.isolation_forest_contamination,
                    random_state=42,
                ),
            ),
        ]
    )


def train_temporal_models(history: pd.DataFrame) -> tuple[dict, dict]:
    """Angle 1 : anomalie temporelle par flux (fallback par ipcc_sector_id)."""
    report = {
        "flux_with_dedicated_model": [],
        "flux_in_sector_fallback": [],
        "sector_fallback_trained": [],
        "flux_insufficient": [],
    }

    if history.empty:
        return {
            "flux_models": {},
            "sector_models": {},
            "flux_stats": {},
            "sector_means": {},
        }, report

    history = _build_temporal_features(history)

    flux_stats: dict[int, dict] = {}
    for flux_id, group in history.groupby("flux_id"):
        flux_stats[int(flux_id)] = {
            "mean": float(group["value_l0"].mean()),
            "std": float(group["value_l0"].std(ddof=0)) if len(group) > 1 else 0.0,
            "last_value": float(group.sort_values("year")["value_l0"].iloc[-1]),
            "n_years": int(len(group)),
            "ipcc_sector_id": int(group["ipcc_sector_id"].iloc[0]),
        }

    flux_models: dict[int, Pipeline] = {}
    fallback_rows = []
    for flux_id, group in history.groupby("flux_id"):
        if len(group) >= settings.min_years_for_flux_model:
            pipeline = _make_pipeline()
            pipeline.fit(group[FEATURE_COLS].values)
            flux_models[int(flux_id)] = pipeline
            report["flux_with_dedicated_model"].append(int(flux_id))
        else:
            fallback_rows.append(group)
            report["flux_in_sector_fallback"].append(int(flux_id))

    sector_models: dict[int, Pipeline] = {}
    if fallback_rows:
        pooled = pd.concat(fallback_rows)
        for ipcc_sector_id, group in pooled.groupby("ipcc_sector_id"):
            if len(group) >= settings.min_samples_for_sector_fallback:
                pipeline = _make_pipeline()
                pipeline.fit(group[FEATURE_COLS].values)
                sector_models[int(ipcc_sector_id)] = pipeline
                report["sector_fallback_trained"].append(int(ipcc_sector_id))

    covered_flux_ids = set(flux_models) | {
        flux_id
        for flux_id, stats in flux_stats.items()
        if stats["ipcc_sector_id"] in sector_models
    }
    report["flux_insufficient"] = [
        flux_id for flux_id in flux_stats if flux_id not in covered_flux_ids
    ]

    artifacts = {
        "flux_models": flux_models,
        "sector_models": sector_models,
        "flux_stats": flux_stats,
        "sector_means": {
            int(k): float(v) for k, v in history.groupby("ipcc_sector_id")["value_l0"].mean().items()
        },
        # Metadonnees utilisees par coherence/monitoring.py pour detecter un
        # modele trop ancien (derive potentielle) ou entraine sur trop peu de
        # donnees.
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "n_training_samples": int(len(history)),
    }
    return artifacts, report


def train_distribution_model(history: pd.DataFrame) -> tuple[dict, dict]:
    """Angle 2 : anomalie de repartition L2, RandomForestRegressor sur (flux_id, activity_sector_id)."""
    report = {"combos_trained": 0, "combos_insufficient": 0, "total_samples": int(len(history))}

    if history.empty:
        return {"model": None, "combo_sample_counts": {}}, report

    x = history[["flux_id", "activity_sector_id"]].values
    y = history["percentage"].astype(float).values

    model = RandomForestRegressor(n_estimators=200, min_samples_leaf=2, random_state=42)
    model.fit(x, y)

    combo_counts = history.groupby(["flux_id", "activity_sector_id"]).size()
    combo_sample_counts = {
        (int(flux_id), int(sector_id)): int(count)
        for (flux_id, sector_id), count in combo_counts.items()
    }
    report["combos_trained"] = sum(
        1 for c in combo_sample_counts.values() if c >= settings.distribution_min_samples_per_combo
    )
    report["combos_insufficient"] = sum(
        1 for c in combo_sample_counts.values() if c < settings.distribution_min_samples_per_combo
    )

    return {
        "model": model,
        "combo_sample_counts": combo_sample_counts,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "n_training_samples": int(len(history)),
    }, report


def main() -> dict:
    settings.model_dir.mkdir(parents=True, exist_ok=True)

    flux_history = data_loader.fetch_validated_flux_history()
    sector_history = data_loader.fetch_validated_sector_ventilation_history()

    temporal_artifacts, temporal_report = train_temporal_models(flux_history)
    joblib.dump(temporal_artifacts, settings.model_dir / "temporal_anomaly.pkl")

    distribution_artifacts, distribution_report = train_distribution_model(sector_history)
    joblib.dump(distribution_artifacts, settings.model_dir / "distribution_anomaly.pkl")

    return {
        "temporal": temporal_report,
        "distribution": distribution_report,
        "n_flux_total": int(flux_history["flux_id"].nunique()) if not flux_history.empty else 0,
        "n_validated_activity_data": int(len(flux_history)),
        "n_sector_ventilation_rows": int(len(sector_history)),
    }


def print_report(report: dict) -> None:
    print("=" * 72)
    print("RAPPORT D'ENTRAINEMENT - CVA AI Service (coherence)")
    print("=" * 72)
    print(f"Donnees VALIDATED (activity_data) utilisees   : {report['n_validated_activity_data']}")
    print(f"Flux distincts avec historique valide          : {report['n_flux_total']}")
    print(f"Lignes de ventilation SECTOR (L2) validees      : {report['n_sector_ventilation_rows']}")
    print()

    t = report["temporal"]
    print(f"--- Anomalie temporelle (seuil dedie: {settings.min_years_for_flux_model} annees/flux,"
          f" fallback secteur: {settings.min_samples_for_sector_fallback} echantillons) ---")
    print(f"  Flux avec modele dedie (HIGH)        : {len(t['flux_with_dedicated_model'])} -> {t['flux_with_dedicated_model']}")
    print(f"  Flux passes en fallback secteur       : {len(t['flux_in_sector_fallback'])} -> {t['flux_in_sector_fallback']}")
    print(f"  Secteurs IPCC avec modele fallback (MEDIUM) : {len(t['sector_fallback_trained'])} -> {t['sector_fallback_trained']}")
    print(f"  Flux en confidence LOW (historique insuffisant) : {len(t['flux_insufficient'])} -> {t['flux_insufficient']}")
    print()

    d = report["distribution"]
    print(f"--- Anomalie de repartition (min {settings.distribution_min_samples_per_combo} echantillons/combo) ---")
    print(f"  Echantillons totaux (lignes SECTOR validees)        : {d['total_samples']}")
    print(f"  Combinaisons (flux, secteur) suffisamment couvertes : {d['combos_trained']}")
    print(f"  Combinaisons (flux, secteur) insuffisantes           : {d['combos_insufficient']}")
    print("=" * 72)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--train-on-demo",
        action="store_true",
        help=(
            "Entraine sur le jeu de donnees SYNTHETIQUE genere par "
            "scripts/generate_demo_dataset.py (SQLite local) au lieu de la base "
            "Postgres de production/dev. Usage demo/soutenance uniquement."
        ),
    )
    parser.add_argument(
        "--demo-db-path",
        type=str,
        default=None,
        help=f"Chemin du SQLite demo (defaut: {DEFAULT_DEMO_SQLITE_PATH})",
    )
    return parser.parse_args()


if __name__ == "__main__":
    _args = parse_args()
    if _args.train_on_demo:
        _demo_path = Path(_args.demo_db_path) if _args.demo_db_path else DEFAULT_DEMO_SQLITE_PATH
        if not _demo_path.exists():
            raise SystemExit(
                f"Dataset demo introuvable: {_demo_path}\n"
                "Generez-le d'abord avec: python ai-service/scripts/generate_demo_dataset.py"
            )
        os.environ[DEMO_SQLITE_ENV_VAR] = str(_demo_path)
        logger.warning(
            "MODE DEMO ACTIVE : entrainement sur donnees SYNTHETIQUES (%s). "
            "Aucune connexion Postgres/production ne sera etablie.",
            _demo_path,
        )

    _report = main()
    print_report(_report)
