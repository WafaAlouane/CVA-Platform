"""
Analyse par groupe de volatilite pays - suite a compare_resilience_v2.py.

Reprend la distribution de variance de gain_score par pays deja calculee a
l'etape 1 (panel complet resilience/data/country_year_panel.csv, annees
1995-2023, prod, LECTURE SEULE), segmente les pays en tertiles (stable =
tertile bas, volatil = tertile haut, tertile moyen ignore ici), et compare
sur le test set reel (n=296, annees >= 2019) :

  - Persistence (t = t-1)
  - LSTM multi-task de prod (RAW_12, RECHARGE, jamais reentraine)
  - LSTM reentraine DELTA_24 (RAW_12 + delta, meilleur des variantes
    testees dans compare_resilience_v2.py - MAE=0.0127 contre 0.0174 pour
    RAW_MA_24 - rechargee depuis model_evaluation/resilience_v2/models/,
    jamais reentraine ici)

Objectif : verifier si le LSTM (prod et/ou DELTA_24) reduit l'ecart avec la
persistence specifiquement sur les pays volatils, ou la dynamique recente
(delta) est supposee porter plus d'information que sur les pays stables.
Le resultat est documente tel quel, qu'il confirme ou infirme l'hypothese.

Sorties dans model_evaluation/results/resilience_v2/ :
  - resilience_by_volatility_table.csv
  - resilience_by_volatility_barchart.png

Run: python ai-service/model_evaluation/resilience_v2/compare_resilience_by_country.py
     (necessite d'avoir lance build_features.py et compare_resilience_v2.py
     au prealable, pour que lstm_delta24.keras existe)
"""
import sys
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
    HORIZON_LABELS,
    MODEL_PATH as PROD_MODEL_PATH,
    SEQUENCES_PATH as PROD_SEQUENCES_PATH,
    TARGETS,
    compute_metrics,
    load_split,
    persistence_baseline_predictions,
)
from resilience_v2.build_features import DELTA_12, ENRICHED_PANEL_PATH, PANEL_PATH, RAW_12  # noqa: E402
from resilience_v2.sequence_builder import build_sequences  # noqa: E402

RESULTS_DIR = MODEL_EVAL_DIR / "results" / "resilience_v2"
DELTA24_MODEL_PATH = Path(__file__).resolve().parent / "models" / "lstm_delta24.keras"

N_TERTILES = 3
LOW_GROUP_LABEL = "stable (tertile bas)"
HIGH_GROUP_LABEL = "volatil (tertile haut)"


def compute_country_volatility_groups() -> pd.Series:
    """Reprend le calcul de l'etape 1: variance de gain_score par pays sur
    le panel complet (1995-2023), segmentee en tertiles. Retourne une
    Series indexee par iso3 avec les labels de groupe (tertile moyen
    conserve mais non utilise dans les comparaisons ci-dessous)."""
    panel = pd.read_csv(PANEL_PATH)
    variance_by_country = panel.groupby("iso3")["gain_score"].var().dropna()
    labels = ["stable (tertile bas)", "moyen (tertile milieu)", "volatil (tertile haut)"]
    groups = pd.qcut(variance_by_country, N_TERTILES, labels=labels)
    return groups, variance_by_country


def metrics_for_mask(y_test: dict, y_pred: dict, mask: np.ndarray) -> dict:
    y_true_subset = {t: y_test[t][mask] for t in TARGETS}
    y_pred_subset = {t: y_pred[t][mask] for t in TARGETS}
    return compute_metrics(y_true_subset, y_pred_subset)


def flatten_group_metrics(model_name: str, group_name: str, n_seq: int, metrics: dict) -> list[dict]:
    rows = []
    for target in TARGETS:
        for h_label in HORIZON_LABELS:
            m = metrics[target][h_label]
            rows.append(
                {
                    "model": model_name,
                    "group": group_name,
                    "n_sequences": n_seq,
                    "target": target,
                    "horizon": h_label,
                    "mae": m["mae"],
                    "rmse": m["rmse"],
                }
            )
    return rows


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    if not DELTA24_MODEL_PATH.exists():
        raise SystemExit(f"Modele DELTA_24 introuvable: {DELTA24_MODEL_PATH} - lancer compare_resilience_v2.py d'abord")

    print("=" * 72)
    print("ANALYSE PAR VOLATILITE PAYS - PERSISTENCE vs LSTM PROD vs LSTM DELTA_24")
    print("=" * 72)

    groups, variance_by_country = compute_country_volatility_groups()
    print(f"\nVariance de gain_score par pays (panel complet 1995-2023, {len(variance_by_country)} pays):")
    print(f"  Tertiles (qcut, 3 groupes): {groups.value_counts().sort_index().to_dict()}")

    # --- Test set de reference (RAW_12) ---
    prod_data = np.load(PROD_SEQUENCES_PATH)
    X_test_raw, y_test, iso3_test = load_split(prod_data, "test")
    print(f"\nSequences de test (n={X_test_raw.shape[0]}), pays distincts: {len(set(iso3_test))}")

    country_group = np.array([groups.get(c, np.nan) for c in iso3_test])
    mask_stable = country_group == LOW_GROUP_LABEL
    mask_volatile = country_group == HIGH_GROUP_LABEL
    print(f"  Sequences groupe stable (tertile bas): {mask_stable.sum()} ({len(set(iso3_test[mask_stable]))} pays)")
    print(f"  Sequences groupe volatil (tertile haut): {mask_volatile.sum()} ({len(set(iso3_test[mask_volatile]))} pays)")

    # --- Predictions des 3 modeles sur le meme test set (RAW_12) ---
    persistence_pred = persistence_baseline_predictions(X_test_raw)

    print(f"\nChargement LSTM prod (RAW_12, pas de reentrainement): {PROD_MODEL_PATH.name}")
    prod_model = keras.models.load_model(PROD_MODEL_PATH)
    raw_pred_prod = prod_model.predict(X_test_raw, verbose=0)
    lstm_prod_pred = (
        {t: raw_pred_prod[t] for t in TARGETS} if isinstance(raw_pred_prod, dict) else {t: raw_pred_prod[i] for i, t in enumerate(TARGETS)}
    )

    print(f"Chargement LSTM DELTA_24 (reentraine exploratoire, pas de reentrainement ici): {DELTA24_MODEL_PATH.name}")
    panel_enriched = pd.read_csv(ENRICHED_PANEL_PATH)
    seqs_delta24 = build_sequences(panel_enriched, RAW_12 + DELTA_12)
    assert np.array_equal(seqs_delta24["iso3_test"], iso3_test), (
        "Le test set DELTA_24 ne correspond pas au test set de reference RAW_12 - comparaison faussee."
    )
    delta24_model = keras.models.load_model(DELTA24_MODEL_PATH)
    raw_pred_delta24 = delta24_model.predict(seqs_delta24["X_test"], verbose=0)
    lstm_delta24_pred = (
        {t: raw_pred_delta24[t] for t in TARGETS}
        if isinstance(raw_pred_delta24, dict)
        else {t: raw_pred_delta24[i] for i, t in enumerate(TARGETS)}
    )

    models = {
        "Persistence (t = t-1)": persistence_pred,
        "LSTM prod (RAW_12)": lstm_prod_pred,
        "LSTM reentraine (DELTA_24)": lstm_delta24_pred,
    }
    masks = {LOW_GROUP_LABEL: mask_stable, HIGH_GROUP_LABEL: mask_volatile}

    all_rows = []
    for model_name, y_pred in models.items():
        for group_name, mask in masks.items():
            metrics = metrics_for_mask(y_test, y_pred, mask)
            all_rows.extend(flatten_group_metrics(model_name, group_name, int(mask.sum()), metrics))

    table = pd.DataFrame(all_rows)
    table_path = RESULTS_DIR / "resilience_by_volatility_table.csv"
    table.to_csv(table_path, index=False)

    summary = table.groupby(["group", "model"])[["mae", "rmse"]].mean().reset_index()
    print("\n--- MAE/RMSE moyen (tous targets x horizons) par groupe de volatilite ---")
    print(summary.to_string(index=False, float_format=lambda v: f"{v:.4f}"))

    # --- Verdict: l'ecart LSTM-Persistence se reduit-il sur les pays volatils ? ---
    def mae_of(group_label: str, model_name: str) -> float:
        return summary[(summary["group"] == group_label) & (summary["model"] == model_name)]["mae"].iloc[0]

    persistence_stable = mae_of(LOW_GROUP_LABEL, "Persistence (t = t-1)")
    persistence_volatile = mae_of(HIGH_GROUP_LABEL, "Persistence (t = t-1)")
    prod_stable = mae_of(LOW_GROUP_LABEL, "LSTM prod (RAW_12)")
    prod_volatile = mae_of(HIGH_GROUP_LABEL, "LSTM prod (RAW_12)")
    delta24_stable = mae_of(LOW_GROUP_LABEL, "LSTM reentraine (DELTA_24)")
    delta24_volatile = mae_of(HIGH_GROUP_LABEL, "LSTM reentraine (DELTA_24)")

    gap_prod_stable = prod_stable - persistence_stable
    gap_prod_volatile = prod_volatile - persistence_volatile
    gap_delta24_stable = delta24_stable - persistence_stable
    gap_delta24_volatile = delta24_volatile - persistence_volatile

    print("\n" + "=" * 72)
    print("VERDICT: le LSTM reduit-il l'ecart avec la persistence sur les pays volatils ?")
    print("=" * 72)
    print(f"Ecart MAE (LSTM - Persistence), groupe stable   : prod={gap_prod_stable:+.4f}  DELTA_24={gap_delta24_stable:+.4f}")
    print(f"Ecart MAE (LSTM - Persistence), groupe volatil   : prod={gap_prod_volatile:+.4f}  DELTA_24={gap_delta24_volatile:+.4f}")

    if gap_prod_volatile < gap_prod_stable or gap_delta24_volatile < gap_delta24_stable:
        which = []
        if gap_prod_volatile < gap_prod_stable:
            which.append("LSTM prod (RAW_12)")
        if gap_delta24_volatile < gap_delta24_stable:
            which.append("LSTM reentraine (DELTA_24)")
        print(
            f"\nHYPOTHESE PARTIELLEMENT OU TOTALEMENT CONFIRMEE pour: {', '.join(which)}. "
            "L'ecart avec la persistence se reduit sur les pays volatils par rapport aux pays "
            "stables, coherent avec l'intuition que la dynamique recente porte plus "
            "d'information la ou les indicateurs bougent davantage d'une annee sur l'autre."
        )
    else:
        print(
            "\nHYPOTHESE INFIRMEE : l'ecart avec la persistence ne se reduit pas (ou s'aggrave) "
            "sur les pays volatils, pour le LSTM prod comme pour DELTA_24. Meme la ou la "
            "variance historique est la plus forte, la persistence reste une baseline difficile "
            "a battre sur ce test set ND-GAIN - resultat documente tel quel, non force."
        )

    if gap_delta24_volatile < gap_prod_volatile:
        print(
            f"\nPar ailleurs, sur le groupe volatil specifiquement, DELTA_24 (ecart={gap_delta24_volatile:+.4f}) "
            f"reduit l'ecart avec la persistence par rapport au LSTM prod (ecart={gap_prod_volatile:+.4f}) : "
            "le delta semble y apporter un signal supplementaire, conforme a l'intuition initiale, "
            "meme si la persistence garde l'avantage en absolu."
        )
    print("=" * 72)

    # --- Barchart ---
    fig, ax = plt.subplots(figsize=(9, 5.5))
    group_order = [LOW_GROUP_LABEL, HIGH_GROUP_LABEL]
    model_order = ["Persistence (t = t-1)", "LSTM prod (RAW_12)", "LSTM reentraine (DELTA_24)"]
    width = 0.25
    x = np.arange(len(group_order))
    for offset, model_name in zip((-width, 0, width), model_order):
        values = [summary[(summary["group"] == g) & (summary["model"] == model_name)]["mae"].iloc[0] for g in group_order]
        ax.bar(x + offset, values, width=width, label=model_name)
    ax.set_xticks(x)
    ax.set_xticklabels(group_order)
    ax.set_ylabel("MAE moyen (tous targets x horizons)")
    ax.set_title("MAE par groupe de volatilite pays (variance historique de gain_score)")
    ax.legend(fontsize=8)
    plt.tight_layout()
    plot_path = RESULTS_DIR / "resilience_by_volatility_barchart.png"
    plt.savefig(plot_path, dpi=150)
    plt.close()

    print(f"\nFichiers generes:\n  {table_path}\n  {plot_path}")


if __name__ == "__main__":
    main()
