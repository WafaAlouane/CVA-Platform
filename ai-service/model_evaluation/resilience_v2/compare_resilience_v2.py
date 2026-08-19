"""
Comparaison approfondie des modeles de resilience climatique (ND-GAIN,
donnees 100% reelles), suite a l'analyse de correlation de build_features.py.

Contexte : compare_resilience.py (v1) a montre que la Persistence bat le
LSTM en prod (RAW_12) sur le test set reel, attribue a la faible variance
annuelle des indicateurs ND-GAIN. build_features.py a ensuite montre que,
parmi les 36 features candidates (12 brutes + 12 delta + 12 moyenne mobile
3 ans), les 12 features delta sont tres peu correlees aux targets a t+1
(rangs 25-36), loin derriere brutes et moyennes mobiles (rangs 1-24).

Consigne utilisateur du 2026-07-16 : inverser l'ordre de priorite des tests
compte tenu de cette analyse :
  1. PRIORITE 1 - RAW_12 + MA3_12 (= SELECTED_24, meilleure correlation)
     comme version "enrichie" principale du LSTM reentraine.
  2. PRIORITE 2 - DELTA_24 (RAW_12 + DELTA_12, version initialement prevue)
     a titre de comparaison/controle, pour verifier empiriquement si elle
     sous-performe comme l'analyse de correlation le laissait presager.
  3. PRIORITE 3 (optionnel, si le temps le permet) - DELTA_MA_36 (36
     features).

Chaque LSTM "enrichi" est REENTRAINE ICI, isole dans
model_evaluation/resilience_v2/models/ (jamais utilise pour remplacer le
modele de prod). Le LSTM de prod (RAW_12) est simplement RECHARGE, jamais
reentraine. Reutilise telles quelles les briques de resilience/model_trainer.py
et model_evaluation/compare_resilience.py (build_model, compute_metrics,
persistence, regression lineaire) : pas de reimplementation.

Nouveaute vs v1 : baseline ARIMA (statsmodels, ordre fixe (1,1,0) par
sequence - un grid search par serie de 8 points n'est pas praticable) en
plus de Persistence et Regression lineaire.

Sorties dans model_evaluation/results/resilience_v2/ :
  - resilience_v2_comparison_table.csv
  - resilience_v2_forecast_comparison.png

Run: python ai-service/model_evaluation/resilience_v2/compare_resilience_v2.py
     (necessite d'avoir lance resilience/build_dataset.py,
     resilience/build_sequences.py et model_evaluation/resilience_v2/
     build_features.py au prealable)
"""
import sys
import time
import warnings
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from tensorflow import keras

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_EVAL_DIR = AI_SERVICE_DIR / "model_evaluation"
sys.path.insert(0, str(AI_SERVICE_DIR))
sys.path.insert(0, str(MODEL_EVAL_DIR))

from resilience.model_trainer import (  # noqa: E402
    BATCH_SIZE,
    EARLY_STOPPING_PATIENCE,
    HORIZON_LABELS,
    MAX_EPOCHS,
    MODEL_PATH as PROD_MODEL_PATH,
    SEQUENCES_PATH as PROD_SEQUENCES_PATH,
    TARGETS,
    as_output_dict,
    build_model,
    compute_metrics,
    load_split,
    persistence_baseline_predictions,
)
from compare_resilience import FEATURE_INDEX, linear_trend_predictions  # noqa: E402
from resilience_v2.build_features import (  # noqa: E402
    DELTA_12,
    ENRICHED_PANEL_PATH,
    MA3_12,
    RAW_12,
)
from resilience_v2.sequence_builder import build_sequences  # noqa: E402

RESULTS_DIR = MODEL_EVAL_DIR / "results" / "resilience_v2"
MODELS_DIR = Path(__file__).resolve().parent / "models"

RUN_PRIORITY_3 = True  # DELTA_MA_36, optionnel - desactiver si temps insuffisant

# Ordre de priorite demande : RAW_MA_24 en 1, DELTA_24 en 2 (controle),
# DELTA_MA_36 en 3 (optionnel).
FEATURE_VARIANTS = [
    ("RAW_MA_24 (priorite 1, SELECTED_24)", RAW_12 + MA3_12, MODELS_DIR / "lstm_raw_ma24.keras"),
    ("DELTA_24 (priorite 2, controle)", RAW_12 + DELTA_12, MODELS_DIR / "lstm_delta24.keras"),
]
if RUN_PRIORITY_3:
    FEATURE_VARIANTS.append(
        ("DELTA_MA_36 (priorite 3, optionnel)", RAW_12 + DELTA_12 + MA3_12, MODELS_DIR / "lstm_delta_ma36.keras")
    )


def train_lstm_variant(name: str, feature_columns: list[str], model_path: Path, panel: pd.DataFrame):
    print(f"\n--- Entrainement LSTM '{name}' ({len(feature_columns)} features) ---")
    seqs = build_sequences(panel, feature_columns)
    n_train, n_val, n_test = seqs["X_train"].shape[0], seqs["X_val"].shape[0], seqs["X_test"].shape[0]
    print(f"  Sequences: train={n_train}, val={n_val}, test={n_test}")
    if n_train < 2220:
        print(
            f"  NOTE: train set plus petit que la prod (2220) car delta/moyenne mobile "
            f"introduisent des NaN en debut de serie par pays ({2220 - n_train} sequences en moins)."
        )

    y_train = {t: seqs[f"y_train_{t}"] for t in TARGETS}
    y_val = {t: seqs[f"y_val_{t}"] for t in TARGETS}

    model = build_model(seqs["X_train"].shape[1], seqs["X_train"].shape[2])

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    callbacks = [
        keras.callbacks.EarlyStopping(monitor="val_loss", patience=EARLY_STOPPING_PATIENCE, restore_best_weights=True),
        keras.callbacks.ModelCheckpoint(filepath=str(model_path), monitor="val_loss", save_best_only=True),
    ]

    t0 = time.time()
    history = model.fit(
        seqs["X_train"],
        as_output_dict(y_train),
        validation_data=(seqs["X_val"], as_output_dict(y_val)),
        batch_size=BATCH_SIZE,
        epochs=MAX_EPOCHS,
        callbacks=callbacks,
        verbose=0,
    )
    elapsed = time.time() - t0
    model.save(model_path)

    n_epochs_run = len(history.history["loss"])
    final_train_loss = history.history["loss"][-1]
    final_val_loss = history.history["val_loss"][-1]
    print(
        f"  Entraine en {elapsed:.0f}s, {n_epochs_run}/{MAX_EPOCHS} epoques "
        f"(early stopping patience={EARLY_STOPPING_PATIENCE}), "
        f"train_loss={final_train_loss:.4f}, val_loss={final_val_loss:.4f}"
    )
    overfit_gap = final_val_loss - final_train_loss
    print(f"  Ecart val_loss - train_loss = {overfit_gap:.4f} (indicateur de surapprentissage si eleve/croissant)")

    raw_predictions = model.predict(seqs["X_test"], verbose=0)
    y_pred = (
        {target: raw_predictions[target] for target in TARGETS}
        if isinstance(raw_predictions, dict)
        else {target: raw_predictions[i] for i, target in enumerate(TARGETS)}
    )
    y_test = {t: seqs[f"y_test_{t}"] for t in TARGETS}

    return {
        "y_pred": y_pred,
        "y_test": y_test,
        "iso3_test": seqs["iso3_test"],
        "n_train": n_train,
        "overfit_gap": overfit_gap,
        "model_path": model_path,
    }


def arima_predictions(X: np.ndarray, feature_index: dict) -> dict:
    """ARIMA(1,1,0) par sequence individuelle (8 points d'entree), ordre
    fixe - un grid search par serie n'est pas praticable a cette longueur.
    Fallback sur la persistence (derniere valeur repetee) si l'ajustement
    echoue a converger (frequent sur des series aussi courtes et plates)."""
    from statsmodels.tsa.arima.model import ARIMA

    n_samples = X.shape[0]
    predictions = {}
    n_fallback_total = 0
    for target in TARGETS:
        col = feature_index[target]
        series_all = X[:, :, col]
        preds = np.empty((n_samples, 3), dtype=np.float32)
        n_fallback = 0
        for i in range(n_samples):
            series = series_all[i]
            try:
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore")
                    fitted = ARIMA(series, order=(1, 1, 0)).fit()
                    forecast = fitted.forecast(steps=3)
                preds[i] = forecast
            except Exception:
                preds[i] = np.repeat(series[-1], 3)
                n_fallback += 1
        predictions[target] = preds
        n_fallback_total += n_fallback
    if n_fallback_total:
        print(f"  ARIMA: repli sur persistence pour {n_fallback_total} (sequence x target) sur {n_samples * len(TARGETS)} (non-convergence)")
    return predictions


def flatten_metrics(model_name: str, metrics: dict) -> list[dict]:
    rows = []
    for target in TARGETS:
        for h_label in HORIZON_LABELS:
            m = metrics[target][h_label]
            rows.append({"model": model_name, "target": target, "horizon": h_label, "mae": m["mae"], "rmse": m["rmse"]})
    return rows


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    if not ENRICHED_PANEL_PATH.exists():
        raise SystemExit(f"Panel enrichi introuvable: {ENRICHED_PANEL_PATH} - lancer build_features.py d'abord")
    if not PROD_SEQUENCES_PATH.exists() or not PROD_MODEL_PATH.exists():
        raise SystemExit("Sequences/modele de prod introuvables - lancer resilience/build_sequences.py et s'assurer que resilience/models/resilience_lstm_v2.keras existe")

    print("=" * 72)
    print("COMPARAISON APPROFONDIE - RESILIENCE CLIMATIQUE (ND-GAIN, donnees reelles)")
    print("Ordre de priorite (suite a l'analyse de correlation build_features.py):")
    print("  1. RAW_12 + MA3_12 (SELECTED_24)  -> LSTM reentraine, version enrichie principale")
    print("  2. RAW_12 + DELTA_12 (DELTA_24)   -> LSTM reentraine, controle/comparaison")
    if RUN_PRIORITY_3:
        print("  3. RAW_12+DELTA_12+MA3_12 (36)    -> LSTM reentraine, optionnel")
    print("=" * 72)

    panel = pd.read_csv(ENRICHED_PANEL_PATH)

    # --- Test set de reference (prod, RAW_12) : LSTM prod + baselines ---
    prod_data = np.load(PROD_SEQUENCES_PATH)
    X_test_raw, y_test, iso3_test_raw = load_split(prod_data, "test")
    print(f"\nSequences de test (RAW_12, reference): {X_test_raw.shape[0]}")

    print(f"Chargement du LSTM de prod (pas de reentrainement): {PROD_MODEL_PATH.name}")
    prod_model = keras.models.load_model(PROD_MODEL_PATH)
    raw_predictions = prod_model.predict(X_test_raw, verbose=0)
    lstm_prod_pred = (
        {target: raw_predictions[target] for target in TARGETS}
        if isinstance(raw_predictions, dict)
        else {target: raw_predictions[i] for i, target in enumerate(TARGETS)}
    )

    persistence_pred = persistence_baseline_predictions(X_test_raw)
    linear_pred = linear_trend_predictions(X_test_raw)

    print("Ajustement ARIMA(1,1,0) par sequence x target (peut prendre 1-2 min)...")
    t0 = time.time()
    arima_pred = arima_predictions(X_test_raw, FEATURE_INDEX)
    print(f"  ARIMA termine en {time.time() - t0:.0f}s")

    all_results = {
        "LSTM multi-task (prod actuel, RAW_12)": (lstm_prod_pred, y_test),
        "Persistence (t = t-1)": (persistence_pred, y_test),
        "Regression lineaire (tendance)": (linear_pred, y_test),
        "ARIMA(1,1,0) par sequence": (arima_pred, y_test),
    }

    # --- LSTM reentraines sur features enrichies (isole, model_evaluation/ uniquement) ---
    variant_overfit_notes = {}
    for name, feature_columns, model_path in FEATURE_VARIANTS:
        result = train_lstm_variant(name, feature_columns, model_path, panel)
        assert np.array_equal(result["iso3_test"], iso3_test_raw), (
            f"Le test set de la variante '{name}' ne correspond pas au test set de reference RAW_12 - "
            "comparaison faussee, a investiguer."
        )
        all_results[f"LSTM reentraine - {name}"] = (result["y_pred"], result["y_test"])
        variant_overfit_notes[name] = result["overfit_gap"]

    # --- Metriques ---
    all_rows = []
    for model_name, (y_pred, y_true) in all_results.items():
        metrics = compute_metrics(y_true, y_pred)
        all_rows.extend(flatten_metrics(model_name, metrics))
    table = pd.DataFrame(all_rows)
    table_path = RESULTS_DIR / "resilience_v2_comparison_table.csv"
    table.to_csv(table_path, index=False)

    summary = table.groupby("model")[["mae", "rmse"]].mean().sort_values("mae")
    print("\n" + "=" * 72)
    print("--- Moyenne MAE/RMSE tous targets x horizons confondus (test set, n=296) ---")
    print(summary.to_string(float_format=lambda v: f"{v:.4f}"))

    print("\n--- Detail par target x horizon (MAE) ---")
    pivot = table.pivot_table(index="target", columns=["model", "horizon"], values="mae")
    print(pivot.to_string(float_format=lambda v: f"{v:.4f}"))

    # --- Verdict global ---
    winner = summary.index[0]
    print("\n" + "=" * 72)
    print(f"MEILLEUR MODELE (MAE moyen global): {winner}")
    print("=" * 72)

    # --- Verdict sur l'hypothese delta vs correlation ---
    raw_ma_name = next(n for n, *_ in FEATURE_VARIANTS if n.startswith("RAW_MA_24"))
    delta_name = next(n for n, *_ in FEATURE_VARIANTS if n.startswith("DELTA_24"))
    mae_raw_ma = summary.loc[f"LSTM reentraine - {raw_ma_name}", "mae"]
    mae_delta = summary.loc[f"LSTM reentraine - {delta_name}", "mae"]
    mae_prod = summary.loc["LSTM multi-task (prod actuel, RAW_12)", "mae"]

    print("\n--- VERDICT: l'hypothese 'delta ameliore la performance' est-elle confirmee ? ---")
    if mae_delta < mae_raw_ma:
        print(
            f"CONFIRMEE (de facon inattendue) : DELTA_24 (MAE={mae_delta:.4f}) bat RAW_MA_24 "
            f"(MAE={mae_raw_ma:.4f}) sur ce test set, malgre la faible correlation brute des "
            "features delta observee dans build_features.py. La correlation lineaire simple "
            "feature->target ne capture visiblement pas tout ce qu'apprend le LSTM a partir "
            "de ces features (non-linearites, interactions) - a documenter comme limite de "
            "l'analyse de correlation preliminaire, pas comme erreur."
        )
    else:
        print(
            f"INFIRMEE, comme l'analyse de correlation le laissait presager : DELTA_24 "
            f"(MAE={mae_delta:.4f}) sous-performe RAW_MA_24 (MAE={mae_raw_ma:.4f}) sur ce test "
            "set. Les features delta, peu correlees aux targets a t+1 (rangs 25-36/36 dans "
            "build_features.py), n'apportent pas de signal exploitable au LSTM ici - "
            "l'analyse de correlation preliminaire etait un bon indicateur predictif."
        )
    print(f"(Pour reference, LSTM prod RAW_12 seul: MAE={mae_prod:.4f})")

    for name, gap in variant_overfit_notes.items():
        flag = "ATTENTION signes de surapprentissage" if gap > 0.02 else "pas de signe marque de surapprentissage"
        print(f"  Ecart val_loss-train_loss pour '{name}': {gap:.4f} ({flag})")

    # --- Plot ---
    target_focus = "global"
    h_idx = 0
    true_vals = y_test[target_focus][:, h_idx]
    order = np.argsort(true_vals)

    fig, axes = plt.subplots(1, 2, figsize=(14, 5))

    ax = axes[0]
    ax.plot(true_vals[order], label="Valeur reelle", color="black", linewidth=2)
    for model_name, (y_pred, _) in all_results.items():
        if model_name == "LSTM multi-task (prod actuel, RAW_12)" or "reentraine" in model_name:
            ax.plot(y_pred[target_focus][:, h_idx][order], label=model_name, alpha=0.8)
    ax.set_xlabel("Sequences de test (triees par valeur reelle)")
    ax.set_ylabel(f"{target_focus}_score (t+1)")
    ax.set_title(f"LSTM: predictions vs reel - {target_focus} (t+1)")
    ax.legend(fontsize=7)

    ax = axes[1]
    model_order = summary.index.tolist()
    rmse_vals = [table[(table["model"] == m) & (table["target"] == target_focus)]["rmse"].mean() for m in model_order]
    ax.barh(model_order, rmse_vals)
    ax.set_xlabel("RMSE moyen (tous horizons)")
    ax.set_title(f"RMSE par modele - {target_focus}")

    plt.tight_layout()
    plot_path = RESULTS_DIR / "resilience_v2_forecast_comparison.png"
    plt.savefig(plot_path, dpi=150)
    plt.close()

    print(f"\nFichiers generes:\n  {table_path}\n  {plot_path}")
    print(f"Modeles reentraines sauvegardes (exploratoire, PAS en prod) dans: {MODELS_DIR}")


if __name__ == "__main__":
    main()
