"""
Compare le modele de detection d'anomalies actuellement en prod (Isolation
Forest, angle 1 "temporel" de coherence/model_trainer.py) a 3 alternatives :
One-Class SVM, Local Outlier Factor (non supervises, meme perimetre que
l'Isolation Forest) et Random Forest Classifier (supervise).

DONNEES : jeu de demo synthetique scripts/demo_dataset.sqlite + son manifest
scripts/demo_dataset_anomalies.json (generes par
scripts/generate_demo_dataset.py). C'est le SEUL endroit du projet ou des
labels d'anomalie existent : la base Postgres de production n'a pas de champ
"anomalie" sur activity_data. Ce script sert donc a justifier le CHOIX
METHODOLOGIQUE du modele (feature engineering, algo), pas a mesurer une
performance en conditions reelles de production.

Perimetre : uniquement les anomalies de type VALUE_DEVIATION (angle 1 -
temporal_anomaly), car ce sont les seules a partager l'espace de features
(value_l0, pct_change, sector_relative) du modele actuellement en prod. Les
anomalies SECTOR_DISTRIBUTION_INVERSION relevent d'un autre modele (angle 2,
distribution_anomaly, un RandomForestRegressor sans labels binaires) et ne
sont pas comparables ici.

Run: python ai-service/model_evaluation/compare_anomaly.py
"""
import json
import sqlite3
import sys
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import f1_score, precision_score, recall_score, roc_auc_score, roc_curve
from sklearn.model_selection import train_test_split
from sklearn.neighbors import LocalOutlierFactor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import OneClassSVM

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_SERVICE_DIR))

from coherence.model_trainer import FEATURE_COLS, _build_temporal_features  # noqa: E402
from coherence.config import settings  # noqa: E402

DB_PATH = AI_SERVICE_DIR / "scripts" / "demo_dataset.sqlite"
MANIFEST_PATH = AI_SERVICE_DIR / "scripts" / "demo_dataset_anomalies.json"
RESULTS_DIR = Path(__file__).resolve().parent / "results"

TEST_SIZE = 0.3
RANDOM_STATE = 42
CONTAMINATION = settings.isolation_forest_contamination  # meme valeur que la prod


def load_history_with_labels() -> pd.DataFrame:
    if not DB_PATH.exists():
        raise SystemExit(
            f"Dataset demo introuvable: {DB_PATH}\n"
            "Generez-le d'abord avec: python ai-service/scripts/generate_demo_dataset.py"
        )
    if not MANIFEST_PATH.exists():
        raise SystemExit(f"Manifest introuvable: {MANIFEST_PATH}")

    conn = sqlite3.connect(str(DB_PATH))
    try:
        history = pd.read_sql(
            """
            SELECT ad.flux_id, f.code AS flux_code, f.ipcc_sector_id, c.year, ad.value_l0
            FROM activity_data ad
            JOIN campaigns c ON ad.campaign_id = c.id
            JOIN flux f ON ad.flux_id = f.id
            WHERE ad.status = 'VALIDATED'
            ORDER BY ad.flux_id, c.year
            """,
            conn,
        )
    finally:
        conn.close()

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    value_deviation_keys = {
        (a["flux_code"], a["year"])
        for a in manifest["injected_anomalies"]
        if a["type"] == "VALUE_DEVIATION"
    }

    history = _build_temporal_features(history)
    history["label"] = history.apply(
        lambda row: int((row["flux_code"], int(row["year"])) in value_deviation_keys), axis=1
    )
    return history


def scores_iforest(X_train: np.ndarray, X_test: np.ndarray):
    pipe = Pipeline([("scaler", StandardScaler()), ("model", IsolationForest(contamination=CONTAMINATION, random_state=RANDOM_STATE))])
    pipe.fit(X_train)
    y_pred = (pipe.predict(X_test) == -1).astype(int)
    y_score = -pipe.decision_function(X_test)  # plus haut = plus anormal
    return y_pred, y_score


def scores_ocsvm(X_train: np.ndarray, X_test: np.ndarray):
    pipe = Pipeline([("scaler", StandardScaler()), ("model", OneClassSVM(nu=CONTAMINATION, kernel="rbf", gamma="scale"))])
    pipe.fit(X_train)
    y_pred = (pipe.predict(X_test) == -1).astype(int)
    y_score = -pipe.decision_function(X_test)
    return y_pred, y_score


def scores_lof(X_train: np.ndarray, X_test: np.ndarray):
    pipe = Pipeline([("scaler", StandardScaler()), ("model", LocalOutlierFactor(n_neighbors=min(20, len(X_train) - 1), contamination=CONTAMINATION, novelty=True))])
    pipe.fit(X_train)
    y_pred = (pipe.predict(X_test) == -1).astype(int)
    y_score = -pipe.decision_function(X_test)
    return y_pred, y_score


def scores_random_forest(X_train, y_train, X_test):
    model = RandomForestClassifier(n_estimators=200, class_weight="balanced", random_state=RANDOM_STATE)
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    y_score = model.predict_proba(X_test)[:, 1]
    return y_pred, y_score


def safe_auc(y_true, y_score) -> float:
    if len(set(y_true)) < 2:
        return float("nan")
    return roc_auc_score(y_true, y_score)


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    history = load_history_with_labels()

    n_total = len(history)
    n_anomalies = int(history["label"].sum())
    print("=" * 72)
    print("COMPARAISON DE MODELES - DETECTION D'ANOMALIES (angle temporel)")
    print("=" * 72)
    print(f"Source: {DB_PATH.name} (SYNTHETIQUE, voir scripts/README_DEMO.md)")
    print(f"Lignes totales: {n_total} | Lignes anomales (VALUE_DEVIATION): {n_anomalies}")
    print("ATTENTION: echantillon tres reduit (jeu de demo) - resultats a portee")
    print("illustrative/methodologique, non une garantie de performance en prod.")
    print()

    X = history[FEATURE_COLS].values
    y = history["label"].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=TEST_SIZE, random_state=RANDOM_STATE, stratify=y
    )
    print(f"Split train/test: {len(X_train)} train / {len(X_test)} test (stratifie sur le label)")
    print(f"Anomalies en test: {int(y_test.sum())} / {len(y_test)}")
    print()

    models = {}
    pred_i, score_i = scores_iforest(X_train, X_test)
    models["Isolation Forest (prod actuel)"] = (pred_i, score_i)

    pred_s, score_s = scores_ocsvm(X_train, X_test)
    models["One-Class SVM"] = (pred_s, score_s)

    pred_l, score_l = scores_lof(X_train, X_test)
    models["Local Outlier Factor"] = (pred_l, score_l)

    pred_r, score_r = scores_random_forest(X_train, y_train, X_test)
    models["Random Forest (supervise)"] = (pred_r, score_r)

    rows = []
    for name, (y_pred, y_score) in models.items():
        rows.append(
            {
                "model": name,
                "precision": precision_score(y_test, y_pred, zero_division=0),
                "recall": recall_score(y_test, y_pred, zero_division=0),
                "f1": f1_score(y_test, y_pred, zero_division=0),
                "auc": safe_auc(y_test, y_score),
            }
        )

    table = pd.DataFrame(rows).sort_values("f1", ascending=False)
    table_path = RESULTS_DIR / "anomaly_comparison_table.csv"
    table.to_csv(table_path, index=False)

    print("--- Resultats (test set) ---")
    print(table.to_string(index=False, float_format=lambda v: f"{v:.3f}"))
    print()

    winner = table.iloc[0]
    print("=" * 72)
    print(f"MEILLEUR MODELE (F1): {winner['model']} (F1={winner['f1']:.3f}, AUC={winner['auc']:.3f})")
    current_row = table[table["model"] == "Isolation Forest (prod actuel)"].iloc[0]
    if winner["model"] == "Isolation Forest (prod actuel)":
        print("-> Le modele en production reste le meilleur choix sur ce critere.")
    elif winner["model"] == "Random Forest (supervise)":
        print(
            f"-> Isolation Forest (prod) obtient F1={current_row['f1']:.3f}, AUC={current_row['auc']:.3f}. "
            "Random Forest fait mieux ici, MAIS il est SUPERVISE (besoin de labels "
            "d'anomalies, indisponibles en production sur les vraies donnees Postgres) "
            "contrairement a Isolation Forest, ce qui justifie le choix non supervise en "
            "prod malgre le score inferieur sur ce jeu de demo."
        )
    else:
        print(
            f"-> Isolation Forest (prod) obtient F1={current_row['f1']:.3f}, AUC={current_row['auc']:.3f}. "
            f"{winner['model']} fait mieux ici tout en restant NON supervise, comme Isolation "
            "Forest : ecart a analyser (contamination, sensibilite au bruit) plutot que "
            "justifie par un besoin de labels absent en production."
        )
    print("=" * 72)

    # --- ROC curves ---
    plt.figure(figsize=(7, 6))
    for name, (_, y_score) in models.items():
        if len(set(y_test)) < 2:
            continue
        fpr, tpr, _ = roc_curve(y_test, y_score)
        auc_val = roc_auc_score(y_test, y_score)
        plt.plot(fpr, tpr, label=f"{name} (AUC={auc_val:.2f})")
    plt.plot([0, 1], [0, 1], linestyle="--", color="grey", label="Aleatoire")
    plt.xlabel("Taux de faux positifs")
    plt.ylabel("Taux de vrais positifs")
    plt.title("Courbes ROC - detection d'anomalies (jeu de demo)")
    plt.legend(loc="lower right", fontsize=8)
    plt.tight_layout()
    roc_path = RESULTS_DIR / "anomaly_roc_curves.png"
    plt.savefig(roc_path, dpi=150)
    plt.close()

    # --- F1 barchart ---
    plt.figure(figsize=(7, 5))
    order = table.sort_values("f1", ascending=True)
    plt.barh(order["model"], order["f1"], color="#4C72B0")
    plt.xlabel("F1-score")
    plt.title("F1-score par modele - detection d'anomalies (jeu de demo)")
    plt.tight_layout()
    f1_path = RESULTS_DIR / "anomaly_f1_barchart.png"
    plt.savefig(f1_path, dpi=150)
    plt.close()

    print(f"\nFichiers generes:\n  {table_path}\n  {roc_path}\n  {f1_path}")


if __name__ == "__main__":
    main()
