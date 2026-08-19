"""
Genere un jeu d'evaluation plus robuste pour la comparaison de modeles de
detection d'anomalies (compare_anomaly_v2.py), en remplacement du dataset
demo initial (97 lignes, amplitude d'anomalie fixe +80-100%, 2 flux touches).

ORIGINE DES DONNEES (a tracer, colonne "source" dans le CSV final) :
  - REAL   : les 26 lignes VALIDATED reellement presentes dans Postgres
             (lues en lecture seule via coherence.data_loader, meme
             mecanisme que coherence/model_trainer.py). Incluses TELLES
             QUELLES comme exemples "normaux" ancres. JAMAIS modifiees,
             JAMAIS utilisees comme anomalie (aucune anomalie n'est
             labellisee en base production : on ne peut pas savoir si une
             ligne VALIDATED est en realite une erreur non detectee).
  - SIMULATED : le volume complementaire necessaire pour atteindre un
             dataset de plusieurs centaines de lignes. 100% simule, mais
             CALIBRE sur les statistiques reelles (moyenne/ecart-type/taux
             de croissance) des 6 flux reels disponibles, avec un repli en
             cascade flux -> secteur IPCC -> global quand les donnees
             directes sont insuffisantes (voir compute_calibration()).
             Les anomalies sont exclusivement injectees dans cette partie
             SIMULATED, jamais dans REAL (pas de fuite : les anomalies sont
             100% simulees par construction, aucune n'est reelle).

Seed fixe (SEED=42) pour toute la generation : reproductible pour une
regeneration en direct en soutenance.

Sorties :
  - model_evaluation/data/eval_dataset.csv
  - model_evaluation/results/calibration_params.json

Run: python ai-service/model_evaluation/generate_eval_dataset.py
"""
import json
import os
import random
import sys
from pathlib import Path

import numpy as np
import pandas as pd

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_SERVICE_DIR))

os.environ.setdefault("AI_DB_PASSWORD", "changeme")  # meme defaut que ai-service/.env

from coherence import data_loader  # noqa: E402
from coherence.model_trainer import _build_temporal_features  # noqa: E402
from sqlalchemy import text  # noqa: E402

SEED = 42
DATA_DIR = Path(__file__).resolve().parent / "data"
RESULTS_DIR = Path(__file__).resolve().parent / "results"
DATASET_PATH = DATA_DIR / "eval_dataset.csv"
CALIBRATION_PATH = RESULTS_DIR / "calibration_params.json"

YEARS = list(range(2016, 2026))  # meme plage que les donnees reelles (2016-2025)
MIN_RECORDS_PER_YEAR = 2
MAX_RECORDS_PER_YEAR = 4
MIN_POINTS_FOR_DIRECT_CALIBRATION = 3  # seuil demande pour calibration flux-level / secteur-level

ANOMALY_RATE = 0.07  # ~5-10% du dataset, cf. contrainte "taux realiste"
ANOMALY_TYPES = ["VALUE_DEVIATION_LIGHT", "VALUE_DEVIATION_MODERATE", "VALUE_DEVIATION_SEVERE", "CONTEXTUAL_SECTOR_MISMATCH"]
AMPLITUDE_RANGES = {
    "VALUE_DEVIATION_LIGHT": (0.15, 0.25),
    "VALUE_DEVIATION_MODERATE": (0.40, 0.60),
    "VALUE_DEVIATION_SEVERE": (0.80, 1.00),
}


def fetch_real_flux_reference() -> pd.DataFrame:
    """Liste complete des flux definis en production (id, code, secteur IPCC).
    Lecture seule, meme moteur que coherence.data_loader."""
    with data_loader.get_engine().connect() as conn:
        rows = conn.execute(text("SELECT id, code, ipcc_sector_id FROM flux ORDER BY id")).fetchall()
    return pd.DataFrame(rows, columns=["flux_id", "flux_code", "ipcc_sector_id"])


def compute_calibration(real_history: pd.DataFrame, flux_ref: pd.DataFrame) -> dict:
    """Cascade de calibration par flux, TRACEE dans le JSON de sortie :
      1) flux_level    : >= MIN_POINTS_FOR_DIRECT_CALIBRATION points reels pour ce flux precis
      2) secteur_fallback : sinon, moyenne/ecart-type/croissance pooles sur TOUTES les
                             lignes reelles des flux du meme secteur IPCC (si >= le meme seuil)
      3) global_fallback  : si le secteur lui-meme n'a aucune donnee reelle exploitable
                             (ex: secteur Agriculture, 0 ligne VALIDATED reelle) - repli sur
                             TOUTES les lignes reelles confondues, explicitement signale.
    Aucune donnee n'est inventee : chaque niveau utilise exclusivement des valeurs REAL.
    """
    calibration = {}

    def stats(df: pd.DataFrame) -> dict:
        sorted_df = df.sort_values("year")
        pct_changes = sorted_df.groupby("flux_id")["value_l0"].pct_change().dropna()
        return {
            "mean": float(df["value_l0"].mean()),
            "std": float(df["value_l0"].std(ddof=0)) if len(df) > 1 else 0.0,
            "growth": float(pct_changes.mean()) if len(pct_changes) > 0 else 0.0,
            "n_real_points": int(len(df)),
        }

    global_stats = stats(real_history) if len(real_history) >= MIN_POINTS_FOR_DIRECT_CALIBRATION else None

    for _, flux_row in flux_ref.iterrows():
        flux_id = int(flux_row["flux_id"])
        flux_code = flux_row["flux_code"]
        ipcc_sector_id = int(flux_row["ipcc_sector_id"])

        own_data = real_history[real_history["flux_id"] == flux_id]
        sector_data = real_history[real_history["ipcc_sector_id"] == ipcc_sector_id]

        if len(own_data) >= MIN_POINTS_FOR_DIRECT_CALIBRATION:
            s = stats(own_data)
            s["source"] = "flux_level"
        elif len(sector_data) >= MIN_POINTS_FOR_DIRECT_CALIBRATION:
            s = stats(sector_data)
            s["source"] = "secteur_fallback"
            s["n_real_points_flux_direct"] = int(len(own_data))
        elif global_stats is not None:
            s = dict(global_stats)
            s["source"] = "global_fallback"
            s["note"] = "Secteur IPCC sans donnees reelles exploitables (aucune ligne VALIDATED)."
        else:
            raise SystemExit(
                "Volume de donnees reelles insuffisant meme pour un repli global "
                f"(<{MIN_POINTS_FOR_DIRECT_CALIBRATION} lignes VALIDATED au total). "
                "Impossible de calibrer une simulation realiste sans fabriquer des "
                "statistiques non fondees sur des donnees reelles."
            )

        s["flux_code"] = flux_code
        s["ipcc_sector_id"] = ipcc_sector_id
        calibration[flux_code] = s

    return calibration


def simulate_normal_series(flux_ref: pd.DataFrame, calibration: dict, rng: random.Random) -> pd.DataFrame:
    rows = []
    activity_data_id = 1
    for _, flux_row in flux_ref.iterrows():
        flux_id = int(flux_row["flux_id"])
        flux_code = flux_row["flux_code"]
        ipcc_sector_id = int(flux_row["ipcc_sector_id"])
        cal = calibration[flux_code]

        base_value = max(cal["mean"], 1.0)
        std = max(cal["std"], base_value * 0.05)  # plancher de bruit pour eviter une serie plate si std reel = 0
        growth = cal["growth"]

        trend_value = base_value
        for year in YEARS:
            n_records = rng.randint(MIN_RECORDS_PER_YEAR, MAX_RECORDS_PER_YEAR)
            for _ in range(n_records):
                noisy_value = max(1.0, rng.gauss(trend_value, std * 0.5))
                rows.append(
                    {
                        "activity_data_id": f"SIM-{activity_data_id}",
                        "flux_id": flux_id,
                        "flux_code": flux_code,
                        "ipcc_sector_id": ipcc_sector_id,
                        "year": year,
                        "value_l0": noisy_value,
                        "source": "SIMULATED",
                        "calibration_source": cal["source"],
                        "label": 0,
                        "type_anomalie": "NONE",
                        "intensite": 0.0,
                    }
                )
                activity_data_id += 1
            trend_value = trend_value * (1 + growth)

    return pd.DataFrame(rows)


def inject_anomalies(sim_df: pd.DataFrame, calibration: dict, rng: random.Random) -> pd.DataFrame:
    """Injecte des anomalies UNIQUEMENT dans les lignes SIMULATED, reparties sur
    plusieurs flux/secteurs differents (pas concentrees sur 2-3 comme le dataset
    demo initial)."""
    df = sim_df.copy()
    n_anomalies = round(ANOMALY_RATE * len(df))

    # Repartition equilibree entre les 4 types demandes.
    type_sequence = [ANOMALY_TYPES[i % len(ANOMALY_TYPES)] for i in range(n_anomalies)]
    rng.shuffle(type_sequence)

    # Echantillonnage sans remise, en essayant de toucher un maximum de flux
    # distincts (melange des index par flux avant tirage sequentiel).
    candidate_idx = list(df.index)
    rng.shuffle(candidate_idx)
    chosen_idx = candidate_idx[:n_anomalies]

    all_flux_codes = df["flux_code"].unique().tolist()

    for idx, anomaly_type in zip(chosen_idx, type_sequence):
        row = df.loc[idx]
        flux_code = row["flux_code"]
        cal = calibration[flux_code]
        trend_estimate = max(cal["mean"], 1.0)

        if anomaly_type in AMPLITUDE_RANGES:
            lo, hi = AMPLITUDE_RANGES[anomaly_type]
            factor = 1 + rng.uniform(lo, hi)
            new_value = row["value_l0"] * factor
            intensite = factor - 1
        else:  # CONTEXTUAL_SECTOR_MISMATCH
            # Valeur plausible EN ABSOLU (calquee sur l'echelle typique d'un
            # AUTRE flux/secteur, donc une valeur "reelle-like" ailleurs dans
            # le dataset) mais incoherente pour CE flux/secteur : le decalage
            # se lit sur sector_relative / pct_change, pas sur un multiplicateur
            # explicite de la tendance propre au flux.
            other_flux_codes = [c for c in all_flux_codes if c != flux_code]
            donor_code = rng.choice(other_flux_codes)
            donor_mean = max(calibration[donor_code]["mean"], 1.0)
            new_value = max(1.0, rng.gauss(donor_mean, donor_mean * 0.05))
            intensite = (new_value - trend_estimate) / trend_estimate

        df.loc[idx, "value_l0"] = new_value
        df.loc[idx, "label"] = 1
        df.loc[idx, "type_anomalie"] = anomaly_type
        df.loc[idx, "intensite"] = round(float(intensite), 4)

    return df


def assemble_dataset(real_history: pd.DataFrame, flux_ref: pd.DataFrame, sim_df_with_anomalies: pd.DataFrame) -> pd.DataFrame:
    real_part = real_history.merge(flux_ref[["flux_id", "flux_code"]], on="flux_id", how="left")
    real_part["activity_data_id"] = [f"REAL-{i}" for i in range(len(real_part))]
    real_part["source"] = "REAL"
    real_part["calibration_source"] = "real_observed"
    real_part["label"] = 0
    real_part["type_anomalie"] = "NONE"
    real_part["intensite"] = 0.0

    cols = [
        "activity_data_id", "flux_id", "flux_code", "ipcc_sector_id", "year", "value_l0",
        "source", "calibration_source", "label", "type_anomalie", "intensite",
    ]
    combined = pd.concat([real_part[cols], sim_df_with_anomalies[cols]], ignore_index=True)

    # Feature engineering IDENTIQUE a la prod (coherence.model_trainer), calculee
    # sur le dataset complet assemble (comme le ferait un entrainement reel).
    combined = _build_temporal_features(combined)
    return combined


def save_calibration_json(calibration: dict, real_history: pd.DataFrame) -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    payload = {
        "seed": SEED,
        "n_real_rows_total": int(len(real_history)),
        "min_points_for_direct_calibration": MIN_POINTS_FOR_DIRECT_CALIBRATION,
        "cascade": ["flux_level", "secteur_fallback", "global_fallback"],
        "flux": calibration,
    }
    CALIBRATION_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


def print_dataset_summary(df: pd.DataFrame, calibration: dict) -> None:
    print("=" * 72)
    print("RESUME DU JEU D'EVALUATION - a inserer dans le rapport")
    print("=" * 72)
    print(f"Seed de generation: {SEED}")
    print(f"Lignes totales: {len(df)}")

    by_source = df["source"].value_counts()
    for source, count in by_source.items():
        print(f"  {source}: {count} lignes ({count / len(df) * 100:.1f}%)")

    n_anomalies = int((df["label"] == 1).sum())
    print(f"\nAnomalies: {n_anomalies} / {len(df)} ({n_anomalies / len(df) * 100:.2f}%)")
    print("Repartition par type:")
    print(df[df["label"] == 1]["type_anomalie"].value_counts().to_string())

    n_flux_anomalous = df[df["label"] == 1]["flux_code"].nunique()
    print(f"\nFlux distincts touches par au moins une anomalie: {n_flux_anomalous} / {df['flux_code'].nunique()}")

    by_cal_source = {}
    for flux_code, cal in calibration.items():
        by_cal_source.setdefault(cal["source"], []).append(flux_code)
    print("\nCalibration par flux (source des statistiques):")
    for source, codes in by_cal_source.items():
        print(f"  {source}: {len(codes)} flux -> {codes}")

    print("=" * 72)


def main() -> None:
    rng = random.Random(SEED)
    np.random.seed(SEED)

    real_history = data_loader.fetch_validated_flux_history()
    if real_history.empty:
        raise SystemExit("Aucune donnee VALIDATED trouvee en base - impossible de calibrer la simulation.")

    flux_ref = fetch_real_flux_reference()

    calibration = compute_calibration(real_history, flux_ref)
    save_calibration_json(calibration, real_history)

    sim_normal = simulate_normal_series(flux_ref, calibration, rng)
    sim_with_anomalies = inject_anomalies(sim_normal, calibration, rng)

    dataset = assemble_dataset(real_history, flux_ref, sim_with_anomalies)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    dataset.to_csv(DATASET_PATH, index=False)

    print_dataset_summary(dataset, calibration)
    print(f"\nDataset ecrit: {DATASET_PATH}")
    print(f"Calibration ecrite: {CALIBRATION_PATH}")


if __name__ == "__main__":
    main()
