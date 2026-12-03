"""
Analyse exploratoire : sensibilite d'Isolation Forest (modele retenu en prod)
a l'hyperparametre `contamination`, sur le dataset v2 (model_evaluation/data/
eval_dataset.csv, 618 lignes, ~6.6% d'anomalies reelles - voir
generate_eval_dataset.py et compare_anomaly_v2.py).

Ne modifie AUCUN fichier de prod (coherence/config.py garde
isolation_forest_contamination=0.15 tel quel) : ce script sert uniquement a
documenter, pour le rapport, une piste de calibration future si l'equipe
souhaite un jour retuner cet hyperparametre.

Valeurs testees :
  - 0.15  : valeur actuellement en production (coherence/config.py)
  - 0.10
  - 0.066 : taux d'anomalies reel du dataset v2 (41/618)
  - 0.05

Validation croisee stratifiee k=5, memes folds (random_state=42) pour les 4
valeurs, afin que les resultats soient directement comparables entre eux.

Sorties dans model_evaluation/results/v2/ :
  - contamination_comparison_table.csv
  - contamination_f1_curve.png

Run: python ai-service/model_evaluation/compare_contamination.py
     (necessite d'avoir lance generate_eval_dataset.py au prealable)
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.metrics import f1_score, precision_score, recall_score
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_SERVICE_DIR))

from coherence.model_trainer import FEATURE_COLS  # noqa: E402
from coherence.config import settings  # noqa: E402
from compare_anomaly_v2 import DATASET_PATH, load_dataset  # noqa: E402

RESULTS_DIR = Path(__file__).resolve().parent / "results" / "v2"

N_SPLITS = 5
RANDOM_STATE = 42

PROD_CONTAMINATION = settings.isolation_forest_contamination
REAL_ANOMALY_RATE = None  # calcule dynamiquement dans main() a partir du dataset
CONTAMINATION_VALUES_STATIC = [0.15, 0.10, 0.05]  # 0.066 (taux reel) insere dynamiquement


def evaluate_contamination(X: np.ndarray, y: np.ndarray, contamination: float) -> pd.DataFrame:
    skf = StratifiedKFold(n_splits=N_SPLITS, shuffle=True, random_state=RANDOM_STATE)
    rows = []
    for fold_idx, (train_idx, test_idx) in enumerate(skf.split(X, y), start=1):
        X_train, X_test = X[train_idx], X[test_idx]
        y_test = y[test_idx]

        pipe = Pipeline(
            [("scaler", StandardScaler()), ("model", IsolationForest(contamination=contamination, random_state=RANDOM_STATE))]
        )
        pipe.fit(X_train)
        y_pred = (pipe.predict(X_test) == -1).astype(int)

        rows.append(
            {
                "contamination": contamination,
                "fold": fold_idx,
                "precision": precision_score(y_test, y_pred, zero_division=0),
                "recall": recall_score(y_test, y_pred, zero_division=0),
                "f1": f1_score(y_test, y_pred, zero_division=0),
            }
        )
    return pd.DataFrame(rows)


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    df = load_dataset()

    X = df[FEATURE_COLS].values
    y = df["label"].values
    real_rate = round(float(y.mean()), 3)

    contamination_values = sorted(set(CONTAMINATION_VALUES_STATIC + [real_rate]), reverse=True)
    labels = {}
    for c in contamination_values:
        tags = []
        if abs(c - PROD_CONTAMINATION) < 1e-9:
            tags.append("actuel prod")
        if abs(c - real_rate) < 1e-9:
            tags.append("taux reel")
        labels[c] = f"{c:.3f}" + (f" ({', '.join(tags)})" if tags else "")

    print("=" * 72)
    print("SENSIBILITE D'ISOLATION FOREST A L'HYPERPARAMETRE 'contamination'")
    print("=" * 72)
    print(f"Dataset: {DATASET_PATH.relative_to(AI_SERVICE_DIR)} ({len(df)} lignes, {int(y.sum())} anomalies, taux reel={real_rate})")
    print(f"Valeur actuelle en production (coherence/config.py): {PROD_CONTAMINATION}")
    print(f"Valeurs testees: {[labels[c] for c in contamination_values]}")
    print("ATTENTION: exploratoire uniquement - aucun fichier de production modifie.")
    print()

    all_folds = pd.concat([evaluate_contamination(X, y, c) for c in contamination_values], ignore_index=True)
    fold_detail_path = RESULTS_DIR / "contamination_comparison_folds_detail.csv"
    all_folds.to_csv(fold_detail_path, index=False)

    summary = all_folds.groupby("contamination")[["precision", "recall", "f1"]].agg(["mean", "std"])
    summary.columns = [f"{metric}_{stat}" for metric, stat in summary.columns]
    summary = summary.reset_index().sort_values("contamination", ascending=False)
    summary["label"] = summary["contamination"].map(labels)

    table_path = RESULTS_DIR / "contamination_comparison_table.csv"
    summary.to_csv(table_path, index=False)

    print("--- Resultats k=5-fold (moyenne +/- ecart-type) ---")
    print(
        summary[["label", "precision_mean", "precision_std", "recall_mean", "recall_std", "f1_mean", "f1_std"]].to_string(
            index=False, float_format=lambda v: f"{v:.3f}"
        )
    )
    print()

    best = summary.sort_values("f1_mean", ascending=False).iloc[0]
    prod_row = summary[summary["contamination"] == PROD_CONTAMINATION].iloc[0]
    print("=" * 72)
    print(f"MEILLEUR F1: contamination={best['label']} (F1={best['f1_mean']:.3f} +/- {best['f1_std']:.3f})")
    if abs(best["contamination"] - PROD_CONTAMINATION) < 1e-9:
        print("-> La valeur actuellement en production reste la meilleure sur ce dataset.")
    else:
        print(
            f"-> La valeur de prod (contamination={PROD_CONTAMINATION}) obtient F1={prod_row['f1_mean']:.3f} +/- {prod_row['f1_std']:.3f}, "
            f"battue par contamination={best['label']}. La relation n'est PAS simplement monotone avec le taux "
            f"reel ({real_rate}) : ne pas supposer que 'plus proche du taux reel = toujours mieux' sans retester. "
            "Piste de calibration a evaluer avec l'equipe (idealement par grid search plus fin) avant tout "
            "changement en production (ce script ne modifie rien, cf. coherence/config.py inchange)."
        )
    print("=" * 72)

    # --- Courbe F1 en fonction de la contamination ---
    plt.figure(figsize=(7, 5))
    ordered = summary.sort_values("contamination")
    plt.errorbar(ordered["contamination"], ordered["f1_mean"], yerr=ordered["f1_std"], marker="o", capsize=4, label="F1 (moyenne +/- ecart-type, 5-fold)")
    plt.axvline(PROD_CONTAMINATION, linestyle="--", color="grey", label=f"Valeur actuelle prod ({PROD_CONTAMINATION})")
    plt.axvline(real_rate, linestyle=":", color="green", label=f"Taux d'anomalies reel ({real_rate})")
    plt.xlabel("contamination")
    plt.ylabel("F1-score")
    plt.title("Isolation Forest - F1 en fonction de la contamination (dataset v2)")
    plt.legend(fontsize=8)
    plt.tight_layout()
    curve_path = RESULTS_DIR / "contamination_f1_curve.png"
    plt.savefig(curve_path, dpi=150)
    plt.close()

    print(f"\nFichiers generes:\n  {table_path}\n  {fold_detail_path}\n  {curve_path}")


if __name__ == "__main__":
    main()
