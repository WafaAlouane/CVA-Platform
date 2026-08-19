"""
Compare le LSTM multi-task de resilience/model_trainer.py (deja entraine,
RECHARGE ici, jamais reentraine) a 2 baselines sur les vraies sequences
ND-GAIN de test (resilience/data/sequences.npz, split test = last_input_year
>= 2019, donnees 100% reelles, aucune simulation) :

  - Persistence : valeur t = valeur t-1 (reprend
    resilience.model_trainer.persistence_baseline_predictions)
  - Regression lineaire (tendance globale) : pour chaque sequence d'entree
    (8 annees), on ajuste une droite sur les 8 valeurs passees de
    l'indicateur cible et on extrapole a t+1/t+2/t+3.

Metriques : MAE et RMSE, par cible x horizon (resilience.model_trainer.
compute_metrics, reutilisee telle quelle - pas de reimplementation).

Si le LSTM ne bat pas la persistence, ce n'est PAS force artificiellement:
c'est un resultat scientifique attendu compte tenu de la faible variance
annuelle des indicateurs ND-GAIN (des scores qui bougent tres peu d'une
annee sur l'autre favorisent mecaniquement un modele "sans changement").

Run: python ai-service/model_evaluation/compare_resilience.py
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from tensorflow import keras

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(AI_SERVICE_DIR))

from resilience.model_trainer import (  # noqa: E402
    HORIZON_LABELS,
    MODEL_PATH,
    SEQUENCES_PATH,
    TARGETS,
    compute_metrics,
    load_split,
    persistence_baseline_predictions,
)

RESULTS_DIR = Path(__file__).resolve().parent / "results"

# Meme mapping que persistence_baseline_predictions, feature -> colonne dans X
FEATURE_INDEX = {
    "global": 0,
    "vulnerability": 1,
    "readiness": 2,
    "water": 3,
    "food": 4,
    "health": 5,
    "ecosystems": 6,
    "habitat": 7,
    "infrastructure": 8,
    "economic": 9,
    "governance": 10,
    "social": 11,
}


def linear_trend_predictions(X: np.ndarray) -> dict:
    """Regression lineaire par sequence: ajuste une droite sur les 8 pas de
    temps d'entree de l'indicateur cible, extrapole a t+1/t+2/t+3."""
    n_timesteps = X.shape[1]
    t_in = np.arange(n_timesteps)
    t_out = np.array([n_timesteps, n_timesteps + 1, n_timesteps + 2])

    predictions = {}
    for target in TARGETS:
        col = FEATURE_INDEX[target]
        series = X[:, :, col]  # (n_samples, n_timesteps)
        n_samples = series.shape[0]
        preds = np.empty((n_samples, 3), dtype=np.float32)
        for i in range(n_samples):
            slope, intercept = np.polyfit(t_in, series[i], deg=1)
            preds[i] = slope * t_out + intercept
        predictions[target] = preds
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

    if not SEQUENCES_PATH.exists():
        raise SystemExit(f"Sequences introuvables: {SEQUENCES_PATH} - lancer build_dataset.py puis build_sequences.py")
    if not MODEL_PATH.exists():
        raise SystemExit(f"Modele LSTM introuvable: {MODEL_PATH}")

    print("=" * 72)
    print("COMPARAISON DE MODELES - RESILIENCE CLIMATIQUE (ND-GAIN, donnees reelles)")
    print("=" * 72)

    data = np.load(SEQUENCES_PATH)
    X_test, y_test, iso3_test = load_split(data, "test")
    print(f"Sequences de test: {X_test.shape[0]} (pays x fenetres, annees >= 2019)")

    print(f"Chargement du LSTM deja entraine (pas de reentrainement): {MODEL_PATH.name}")
    model = keras.models.load_model(MODEL_PATH)
    raw_predictions = model.predict(X_test, verbose=0)
    lstm_pred = (
        {target: raw_predictions[target] for target in TARGETS}
        if isinstance(raw_predictions, dict)
        else {target: raw_predictions[i] for i, target in enumerate(TARGETS)}
    )

    persistence_pred = persistence_baseline_predictions(X_test)
    linear_pred = linear_trend_predictions(X_test)

    lstm_metrics = compute_metrics(y_test, lstm_pred)
    persistence_metrics = compute_metrics(y_test, persistence_pred)
    linear_metrics = compute_metrics(y_test, linear_pred)

    all_rows = (
        flatten_metrics("LSTM multi-task (prod actuel)", lstm_metrics)
        + flatten_metrics("Persistence (t = t-1)", persistence_metrics)
        + flatten_metrics("Regression lineaire (tendance)", linear_metrics)
    )
    table = pd.DataFrame(all_rows)
    table_path = RESULTS_DIR / "resilience_comparison_table.csv"
    table.to_csv(table_path, index=False)

    summary = table.groupby("model")[["mae", "rmse"]].mean().sort_values("mae")
    print("\n--- Moyenne MAE/RMSE tous targets x horizons confondus (test set) ---")
    print(summary.to_string(float_format=lambda v: f"{v:.4f}"))

    print("\n--- Detail par target x horizon (MAE) ---")
    pivot = table.pivot_table(index="target", columns=["model", "horizon"], values="mae")
    print(pivot.to_string(float_format=lambda v: f"{v:.4f}"))

    winner = summary.index[0]
    print("\n" + "=" * 72)
    print(f"MEILLEUR MODELE (MAE moyen): {winner}")
    if winner == "Persistence (t = t-1)":
        print(
            "-> La persistence bat le LSTM sur ce test set. C'est un resultat attendu: "
            "les indicateurs ND-GAIN varient tres peu d'une annee sur l'autre (faible "
            "variance annuelle), ce qui favorise mecaniquement une baseline 'sans "
            "changement'. Ce n'est pas force ici - resultat scientifique a documenter "
            "tel quel. Le LSTM garde son interet pour capter des inflexions de tendance "
            "que la persistence ne peut jamais anticiper par construction."
        )
    elif winner == "LSTM multi-task (prod actuel)":
        print("-> Le LSTM en production bat les 2 baselines sur ce test set reel.")
    else:
        print("-> La regression lineaire bat le LSTM et la persistence sur ce test set.")
    print("=" * 72)

    # --- Plot: predictions vs valeurs reelles ---
    target_focus = "global"
    h_idx = 0  # t+1
    true_vals = y_test[target_focus][:, h_idx]
    order = np.argsort(true_vals)

    fig, axes = plt.subplots(1, 2, figsize=(13, 5))

    ax = axes[0]
    ax.plot(true_vals[order], label="Valeur reelle", color="black", linewidth=2)
    ax.plot(lstm_pred[target_focus][:, h_idx][order], label="LSTM", alpha=0.8)
    ax.plot(persistence_pred[target_focus][:, h_idx][order], label="Persistence", alpha=0.8)
    ax.plot(linear_pred[target_focus][:, h_idx][order], label="Regression lineaire", alpha=0.8)
    ax.set_xlabel("Sequences de test (triees par valeur reelle)")
    ax.set_ylabel(f"{target_focus}_score (t+1)")
    ax.set_title(f"Predictions vs reel - {target_focus} (t+1)")
    ax.legend(fontsize=8)

    ax = axes[1]
    width = 0.25
    x = np.arange(len(HORIZON_LABELS))
    for offset, (name, metrics) in zip(
        (-width, 0, width),
        [("LSTM", lstm_metrics), ("Persistence", persistence_metrics), ("Reg. lineaire", linear_metrics)],
    ):
        rmse_by_h = [metrics[target_focus][h]["rmse"] for h in HORIZON_LABELS]
        ax.bar(x + offset, rmse_by_h, width=width, label=name)
    ax.set_xticks(x)
    ax.set_xticklabels(HORIZON_LABELS)
    ax.set_ylabel("RMSE")
    ax.set_title(f"RMSE par horizon - {target_focus}")
    ax.legend(fontsize=8)

    plt.tight_layout()
    plot_path = RESULTS_DIR / "resilience_forecast_comparison.png"
    plt.savefig(plot_path, dpi=150)
    plt.close()

    print(f"\nFichiers generes:\n  {table_path}\n  {plot_path}")


if __name__ == "__main__":
    main()
