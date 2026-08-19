"""
Version 2 de la comparaison de modeles de detection d'anomalies.

Difference avec compare_anomaly.py (conserve tel quel pour l'historique) :
  - DONNEES : model_evaluation/data/eval_dataset.csv, genere par
    generate_eval_dataset.py (618 lignes, 4.2% REAL / 95.8% SIMULATED calibre
    sur les vraies statistiques flux/secteur, ~7% d'anomalies reparties sur
    4 types x intensites variees et 20/20 flux reels touches), au lieu du
    dataset demo (97 lignes, 1 seule amplitude, 2 flux).
  - VALIDATION CROISEE STRATIFIEE k=5 (StratifiedKFold) au lieu d'un split
    unique : chaque metrique est rapportee en moyenne +/- ecart-type sur les
    5 folds.
  - Courbes Precision-Recall en plus des courbes ROC.
  - Analyse de sensibilite au seuil pour Isolation Forest (precision et
    rappel en fonction du seuil de decision, sur les scores out-of-fold).
  - Tableau croise type d'anomalie x modele (taux de detection = rappel par
    categorie), calcule lui aussi sur les predictions out-of-fold (chaque
    ligne du dataset est predite exactement une fois, par un modele qui ne
    l'a jamais vue en entrainement - pas de fuite).

Le modele retenu en production reste Isolation Forest ; ce script sert
uniquement a documenter la robustesse de ce choix pour le rapport, il ne
declenche aucun changement de modele en prod.

Sorties dans model_evaluation/results/v2/ (ne touche pas aux fichiers v1) :
  - anomaly_comparison_kfold_table.csv
  - anomaly_roc_curves.png
  - anomaly_pr_curves.png
  - anomaly_threshold_sensitivity_isolationforest.png
  - anomaly_detection_by_type.csv

Run: python ai-service/model_evaluation/compare_anomaly_v2.py
     (necessite d'avoir lance generate_eval_dataset.py au prealable)
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import (
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold
from sklearn.neighbors import LocalOutlierFactor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import OneClassSVM

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_SERVICE_DIR))

from coherence.model_trainer import FEATURE_COLS  # noqa: E402
from coherence.config import settings  # noqa: E402

DATASET_PATH = Path(__file__).resolve().parent / "data" / "eval_dataset.csv"
RESULTS_DIR = Path(__file__).resolve().parent / "results" / "v2"

N_SPLITS = 5
RANDOM_STATE = 42
CONTAMINATION = settings.isolation_forest_contamination  # meme hyperparametre que la prod, non retune sur ce dataset


def load_dataset() -> pd.DataFrame:
    if not DATASET_PATH.exists():
        raise SystemExit(
            f"Dataset d'evaluation introuvable: {DATASET_PATH}\n"
            "Generez-le d'abord avec: python ai-service/model_evaluation/generate_eval_dataset.py"
        )
    return pd.read_csv(DATASET_PATH)


def fit_predict_iforest(X_train, y_train, X_test):
    pipe = Pipeline([("scaler", StandardScaler()), ("model", IsolationForest(contamination=CONTAMINATION, random_state=RANDOM_STATE))])
    pipe.fit(X_train)
    y_pred = (pipe.predict(X_test) == -1).astype(int)
    y_score = -pipe.decision_function(X_test)
    return y_pred, y_score


def fit_predict_ocsvm(X_train, y_train, X_test):
    pipe = Pipeline([("scaler", StandardScaler()), ("model", OneClassSVM(nu=CONTAMINATION, kernel="rbf", gamma="scale"))])
    pipe.fit(X_train)
    y_pred = (pipe.predict(X_test) == -1).astype(int)
    y_score = -pipe.decision_function(X_test)
    return y_pred, y_score


def fit_predict_lof(X_train, y_train, X_test):
    pipe = Pipeline([("scaler", StandardScaler()), ("model", LocalOutlierFactor(n_neighbors=min(20, len(X_train) - 1), contamination=CONTAMINATION, novelty=True))])
    pipe.fit(X_train)
    y_pred = (pipe.predict(X_test) == -1).astype(int)
    y_score = -pipe.decision_function(X_test)
    return y_pred, y_score


def fit_predict_rf(X_train, y_train, X_test):
    model = RandomForestClassifier(n_estimators=200, class_weight="balanced", random_state=RANDOM_STATE)
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    y_score = model.predict_proba(X_test)[:, 1]
    return y_pred, y_score


MODEL_FUNCS = {
    "Isolation Forest (prod actuel)": fit_predict_iforest,
    "One-Class SVM": fit_predict_ocsvm,
    "Local Outlier Factor": fit_predict_lof,
    "Random Forest (supervise)": fit_predict_rf,
}


def safe_auc(y_true, y_score) -> float:
    if len(set(y_true)) < 2:
        return float("nan")
    return roc_auc_score(y_true, y_score)


def run_cross_validation(X: np.ndarray, y: np.ndarray):
    """Retourne (fold_metrics_df, oof_scores dict, oof_preds dict)."""
    skf = StratifiedKFold(n_splits=N_SPLITS, shuffle=True, random_state=RANDOM_STATE)

    oof_scores = {name: np.full(len(y), np.nan) for name in MODEL_FUNCS}
    oof_preds = {name: np.full(len(y), -1, dtype=int) for name in MODEL_FUNCS}
    fold_rows = []

    for fold_idx, (train_idx, test_idx) in enumerate(skf.split(X, y), start=1):
        X_train, X_test = X[train_idx], X[test_idx]
        y_train, y_test = y[train_idx], y[test_idx]

        for name, fn in MODEL_FUNCS.items():
            y_pred, y_score = fn(X_train, y_train, X_test)
            oof_scores[name][test_idx] = y_score
            oof_preds[name][test_idx] = y_pred

            fold_rows.append(
                {
                    "model": name,
                    "fold": fold_idx,
                    "precision": precision_score(y_test, y_pred, zero_division=0),
                    "recall": recall_score(y_test, y_pred, zero_division=0),
                    "f1": f1_score(y_test, y_pred, zero_division=0),
                    "auc": safe_auc(y_test, y_score),
                }
            )

    return pd.DataFrame(fold_rows), oof_scores, oof_preds


def summarize_folds(fold_df: pd.DataFrame) -> pd.DataFrame:
    summary = fold_df.groupby("model")[["precision", "recall", "f1", "auc"]].agg(["mean", "std"])
    summary.columns = [f"{metric}_{stat}" for metric, stat in summary.columns]
    return summary.reset_index().sort_values("f1_mean", ascending=False)


def plot_roc_curves(y: np.ndarray, oof_scores: dict, out_path: Path) -> None:
    plt.figure(figsize=(7, 6))
    for name, scores in oof_scores.items():
        fpr, tpr, _ = roc_curve(y, scores)
        auc_val = roc_auc_score(y, scores)
        plt.plot(fpr, tpr, label=f"{name} (AUC={auc_val:.2f})")
    plt.plot([0, 1], [0, 1], linestyle="--", color="grey", label="Aleatoire")
    plt.xlabel("Taux de faux positifs")
    plt.ylabel("Taux de vrais positifs")
    plt.title("Courbes ROC (predictions out-of-fold, 5-fold CV)")
    plt.legend(loc="lower right", fontsize=8)
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()


def plot_pr_curves(y: np.ndarray, oof_scores: dict, out_path: Path) -> None:
    baseline_precision = y.mean()
    plt.figure(figsize=(7, 6))
    for name, scores in oof_scores.items():
        precision, recall, _ = precision_recall_curve(y, scores)
        plt.plot(recall, precision, label=name)
    plt.axhline(baseline_precision, linestyle="--", color="grey", label=f"Aleatoire (precision={baseline_precision:.3f})")
    plt.xlabel("Rappel")
    plt.ylabel("Precision")
    plt.title("Courbes Precision-Recall (predictions out-of-fold, 5-fold CV)")
    plt.legend(loc="upper right", fontsize=8)
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()


def plot_threshold_sensitivity(y: np.ndarray, iforest_scores: np.ndarray, out_path: Path) -> None:
    precision, recall, thresholds = precision_recall_curve(y, iforest_scores)
    plt.figure(figsize=(7, 5))
    plt.plot(thresholds, precision[:-1], label="Precision")
    plt.plot(thresholds, recall[:-1], label="Rappel")
    plt.xlabel("Seuil de decision (score anomalie, out-of-fold)")
    plt.ylabel("Score")
    plt.title("Sensibilite au seuil - Isolation Forest (prod)")
    plt.legend(fontsize=8)
    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close()


def detection_rate_by_type(df: pd.DataFrame, oof_preds: dict) -> pd.DataFrame:
    anomalous = df[df["label"] == 1].copy()
    rows = []
    for anomaly_type, group in anomalous.groupby("type_anomalie"):
        idx = group.index.to_numpy()
        row = {"type_anomalie": anomaly_type, "n_cas": len(idx)}
        for name, preds in oof_preds.items():
            row[name] = float(preds[idx].mean())  # taux de detection = rappel par categorie
        rows.append(row)
    return pd.DataFrame(rows).sort_values("type_anomalie")


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    df = load_dataset()

    n_total = len(df)
    n_anomalies = int((df["label"] == 1).sum())
    print("=" * 72)
    print("COMPARAISON DE MODELES v2 - DETECTION D'ANOMALIES (validation croisee k=5)")
    print("=" * 72)
    print(f"Source: {DATASET_PATH.relative_to(AI_SERVICE_DIR)}")
    print(f"  REAL: {int((df['source'] == 'REAL').sum())} | SIMULATED: {int((df['source'] == 'SIMULATED').sum())}")
    print(f"Lignes totales: {n_total} | Anomalies: {n_anomalies} ({n_anomalies / n_total * 100:.2f}%)")
    print(f"Contamination utilisee (IF/OCSVM/LOF, = hyperparametre prod actuel): {CONTAMINATION}")
    print()

    X = df[FEATURE_COLS].values
    y = df["label"].values

    fold_df, oof_scores, oof_preds = run_cross_validation(X, y)
    fold_df_path = RESULTS_DIR / "anomaly_comparison_kfold_folds_detail.csv"
    fold_df.to_csv(fold_df_path, index=False)

    summary = summarize_folds(fold_df)
    summary_path = RESULTS_DIR / "anomaly_comparison_kfold_table.csv"
    summary.to_csv(summary_path, index=False)

    print(f"--- Resultats k={N_SPLITS}-fold (moyenne +/- ecart-type) ---")
    display_cols = ["model", "precision_mean", "precision_std", "recall_mean", "recall_std", "f1_mean", "f1_std", "auc_mean", "auc_std"]
    print(summary[display_cols].to_string(index=False, float_format=lambda v: f"{v:.3f}"))
    print()

    winner = summary.iloc[0]
    current = summary[summary["model"] == "Isolation Forest (prod actuel)"].iloc[0]
    print("=" * 72)
    print(f"MEILLEUR MODELE (F1 moyen): {winner['model']} (F1={winner['f1_mean']:.3f} +/- {winner['f1_std']:.3f})")
    if winner["model"] == "Isolation Forest (prod actuel)":
        print("-> Confirme sur un dataset plus large et plus varie : le modele en production reste le meilleur choix.")
    elif winner["model"] == "Random Forest (supervise)":
        print(
            f"-> Isolation Forest (prod) : F1={current['f1_mean']:.3f} +/- {current['f1_std']:.3f}. "
            "Random Forest fait mieux mais reste SUPERVISE (labels indisponibles en "
            "production reelle), ce qui justifie toujours le choix non supervise malgre "
            "l'ecart de score observe ici sur un dataset calibre mais partiellement simule."
        )
    else:
        print(
            f"-> Isolation Forest (prod) : F1={current['f1_mean']:.3f} +/- {current['f1_std']:.3f}. "
            f"{winner['model']} fait mieux ici tout en restant NON supervise comme Isolation "
            "Forest : ecart a analyser plus finement (contamination, hyperparametres) avant "
            "d'envisager un changement en production."
        )
    print("=" * 72)

    plot_roc_curves(y, oof_scores, RESULTS_DIR / "anomaly_roc_curves.png")
    plot_pr_curves(y, oof_scores, RESULTS_DIR / "anomaly_pr_curves.png")
    plot_threshold_sensitivity(
        y, oof_scores["Isolation Forest (prod actuel)"], RESULTS_DIR / "anomaly_threshold_sensitivity_isolationforest.png"
    )

    crosstab = detection_rate_by_type(df, oof_preds)
    crosstab_path = RESULTS_DIR / "anomaly_detection_by_type.csv"
    crosstab.to_csv(crosstab_path, index=False)

    print("\n--- Taux de detection par type d'anomalie (predictions out-of-fold) ---")
    print(crosstab.to_string(index=False, float_format=lambda v: f"{v:.3f}"))

    print(f"\nFichiers generes dans {RESULTS_DIR}:")
    for p in [fold_df_path, summary_path, crosstab_path]:
        print(f"  {p.name}")
    print("  anomaly_roc_curves.png")
    print("  anomaly_pr_curves.png")
    print("  anomaly_threshold_sensitivity_isolationforest.png")


if __name__ == "__main__":
    main()
