"""
Feature engineering exploratoire pour le LSTM de resilience climatique.

Enrichit le panel pays/annee ND-GAIN (resilience/data/country_year_panel.csv,
donnees de PROD, lu ici en lecture seule - jamais modifie ni reecrit) avec,
pour chacune des 12 features brutes deja utilisees par le LSTM en prod
(resilience.build_sequences.FEATURE_COLUMNS) :

  - delta_<feature>  = valeur(t) - valeur(t-1)            [NOUVEAU]
  - ma3_<feature>    = moyenne mobile sur 3 ans (t, t-1, t-2)  [NOUVEAU, variante]

Pas de pct_change : juge redondant avec le delta sur des indicateurs a
variance annuelle deja tres faible (cf. compare_resilience.py).

Versions de features documentees ici (decision utilisateur du 2026-07-16) :

  - RAW_12       : les 12 features brutes de prod, INCHANGEES (reference).
  - DELTA_24     : RAW_12 + les 12 delta -> 24 features. VERSION PRINCIPALE
                   testee dans compare_resilience_v2.py pour le LSTM
                   reentraine.
  - DELTA_MA_36  : RAW_12 + 12 delta + 12 moyenne mobile 3 ans -> 36
                   features. VARIANTE, a tester seulement si DELTA_24 ne
                   suffit pas / si on veut voir l'apport de la moyenne
                   mobile.
  - SELECTED_24  : fallback anti-surapprentissage. Si DELTA_MA_36 (36
                   features pour 2220 sequences d'entrainement) montre des
                   signes de surapprentissage, on peut retomber sur une
                   selection des 24 features (parmi les 36 candidates) les
                   plus correlees (en valeur absolue, moyennee sur les 7
                   targets a horizon t+1) plutot que sur le decoupage brut
                   raw/delta. Ce script calcule et exporte ce classement de
                   correlation ; c'est compare_resilience_v2.py qui decide,
                   au vu des resultats, laquelle des versions retenir.

Ce script ne touche a AUCUN fichier de resilience/ (prod). Toutes les
sorties vont dans model_evaluation/resilience_v2/data/.

Run: python ai-service/model_evaluation/resilience_v2/build_features.py
     (necessite que resilience/data/country_year_panel.csv existe deja,
     cf. resilience/build_dataset.py)
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(AI_SERVICE_DIR))

from resilience.build_sequences import FEATURE_COLUMNS, SECTOR_TARGETS  # noqa: E402

PANEL_PATH = AI_SERVICE_DIR / "resilience" / "data" / "country_year_panel.csv"
OUTPUT_DIR = Path(__file__).resolve().parent / "data"
ENRICHED_PANEL_PATH = OUTPUT_DIR / "country_year_panel_enriched.csv"
CORRELATION_PATH = OUTPUT_DIR / "feature_correlation_with_targets.csv"

MA_WINDOW = 3

RAW_12 = list(FEATURE_COLUMNS)
DELTA_12 = [f"delta_{c}" for c in RAW_12]
MA3_12 = [f"ma{MA_WINDOW}_{c}" for c in RAW_12]

# Versions de features candidates (documentees dans le docstring ci-dessus)
FEATURE_SETS = {
    "RAW_12": RAW_12,
    "DELTA_24": RAW_12 + DELTA_12,
    "DELTA_MA_36": RAW_12 + DELTA_12 + MA3_12,
}


def load_prod_panel() -> pd.DataFrame:
    if not PANEL_PATH.exists():
        raise SystemExit(
            f"Panel ND-GAIN introuvable: {PANEL_PATH}\n"
            "Generez-le d'abord avec: python ai-service/resilience/build_dataset.py"
        )
    return pd.read_csv(PANEL_PATH)


def enrich_panel(panel: pd.DataFrame) -> pd.DataFrame:
    """Ajoute delta_* et ma{MA_WINDOW}_* pour les 12 features brutes,
    calcules par pays (groupby iso3), trie par annee."""
    panel = panel.sort_values(["iso3", "year"]).reset_index(drop=True)
    enriched = panel.copy()

    grouped = panel.groupby("iso3")[RAW_12]
    delta_df = grouped.diff()
    delta_df.columns = DELTA_12

    ma_df = grouped.transform(lambda s: s.rolling(window=MA_WINDOW, min_periods=MA_WINDOW).mean())
    ma_df.columns = MA3_12

    enriched = pd.concat([enriched, delta_df, ma_df], axis=1)
    return enriched


def compute_feature_target_correlation(enriched: pd.DataFrame, candidate_features: list[str]) -> pd.DataFrame:
    """Pour chaque feature candidate, correlation de Pearson entre sa valeur
    a l'annee t et chaque target (SECTOR_TARGETS) a l'annee t+1, par pays.
    Sert de base a un fallback 'selection des features les plus correlees
    aux targets' si DELTA_MA_36 s'avere trop riche pour 2220 sequences
    d'entrainement."""
    df = enriched.sort_values(["iso3", "year"]).copy()

    target_next = {}
    for sector, column in SECTOR_TARGETS.items():
        target_next[f"target_{sector}_t+1"] = df.groupby("iso3")[column].shift(-1)

    rows = []
    for feature in candidate_features:
        abs_corrs = []
        for target_name, target_series in target_next.items():
            valid = df[feature].notna() & target_series.notna()
            if valid.sum() < 30:
                continue
            corr = df.loc[valid, feature].corr(target_series[valid])
            abs_corrs.append(abs(corr) if pd.notna(corr) else np.nan)
        mean_abs_corr = float(np.nanmean(abs_corrs)) if abs_corrs else np.nan
        rows.append({"feature": feature, "mean_abs_corr_with_targets_t+1": mean_abs_corr})

    result = pd.DataFrame(rows).sort_values("mean_abs_corr_with_targets_t+1", ascending=False).reset_index(drop=True)
    result["rank"] = result.index + 1
    return result


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    panel = load_prod_panel()
    print("=" * 72)
    print("FEATURE ENGINEERING EXPLORATOIRE - RESILIENCE LSTM (v2)")
    print("=" * 72)
    print(f"Panel source (prod, lecture seule): {PANEL_PATH.relative_to(AI_SERVICE_DIR)}")
    print(f"  {len(panel)} lignes, {panel['iso3'].nunique()} pays, annees {panel['year'].min()}-{panel['year'].max()}")

    enriched = enrich_panel(panel)

    n_delta_nan = int(enriched[DELTA_12[0]].isna().sum())
    n_ma3_nan = int(enriched[MA3_12[0]].isna().sum())
    print(f"\nFeatures ajoutees : {len(DELTA_12)} delta (1 NaN/pays en tete de serie, {n_delta_nan} lignes au total)")
    print(f"                    {len(MA3_12)} moyenne mobile {MA_WINDOW} ans ({MA_WINDOW - 1} NaN/pays en tete, {n_ma3_nan} lignes au total)")
    print("(Pas de pct_change : redondant avec delta sur ces indicateurs a faible variance annuelle.)")

    enriched.to_csv(ENRICHED_PANEL_PATH, index=False)
    print(f"\nPanel enrichi sauvegarde: {ENRICHED_PANEL_PATH.relative_to(AI_SERVICE_DIR)} ({enriched.shape[0]} lignes x {enriched.shape[1]} colonnes)")

    print("\n--- Versions de features documentees ---")
    for name, cols in FEATURE_SETS.items():
        print(f"  {name:<12} ({len(cols):>2} features): {cols}")
    print(
        "\n  RAW_12      : reference, features brutes deja utilisees en prod (inchangees).\n"
        "  DELTA_24    : VERSION PRINCIPALE testee dans compare_resilience_v2.py pour le\n"
        "                LSTM reentraine (12 brutes + 12 delta).\n"
        "  DELTA_MA_36 : variante avec en plus la moyenne mobile 3 ans, a tester si besoin\n"
        "                (36 features pour 2220 sequences d'entrainement -> risque de\n"
        "                surapprentissage plus eleve, a surveiller via le val_loss)."
    )

    correlation = compute_feature_target_correlation(enriched, FEATURE_SETS["DELTA_MA_36"])
    correlation.to_csv(CORRELATION_PATH, index=False)
    print(f"\n--- Correlation |Pearson| moyenne feature -> targets (t+1), fallback de selection ---")
    print(correlation.to_string(index=False, float_format=lambda v: f"{v:.4f}"))

    selected_24 = correlation.head(24)["feature"].tolist()
    print(f"\nSELECTED_24 (fallback, top 24/36 par correlation moyenne avec les targets):")
    print(f"  {selected_24}")
    print(
        "\nA n'utiliser dans compare_resilience_v2.py QUE si DELTA_MA_36 (36 features) montre\n"
        "des signes de surapprentissage (ecart train/val qui se creuse) plus marques que\n"
        "DELTA_24 (24 features) - la decision et sa justification doivent etre documentees\n"
        "dans le rapport de comparaison, pas forcees a l'avance ici."
    )

    print(f"\nFichiers generes:\n  {ENRICHED_PANEL_PATH}\n  {CORRELATION_PATH}")


if __name__ == "__main__":
    main()
