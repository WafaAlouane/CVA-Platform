"""
Construction de sequences (fenetres glissantes) a partir du panel ND-GAIN
ENRICHI (build_features.py), generalisant resilience.build_sequences.
build_country_windows / assign_split a une liste de features arbitraire (au
lieu des 12 features brutes figees).

Reutilise TELS QUELS les hyperparametres de fenetrage et les bornes de split
chronologique de la prod (resilience.build_sequences), pour que les
sequences produites ici restent directement comparables a
resilience/data/sequences.npz (meme fenetre d'entree, mêmes horizons, meme
decoupage annuel train/val/test). Ne modifie ni n'importe aucun fichier de
resilience/ - lecture seule des constantes.
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(AI_SERVICE_DIR))

from resilience.build_sequences import (  # noqa: E402
    HORIZONS,
    INPUT_WINDOW,
    SECTOR_TARGETS,
    TOTAL_WINDOW,
    assign_split,
)


def build_country_windows(country_df: pd.DataFrame, feature_columns: list[str]):
    required_columns = sorted(set(feature_columns) | set(SECTOR_TARGETS.values()))
    country_df = country_df.set_index("year").sort_index()
    years = country_df.index.to_numpy()

    for start_idx in range(len(years) - TOTAL_WINDOW + 1):
        window_years = years[start_idx : start_idx + TOTAL_WINDOW]

        if not np.array_equal(window_years, np.arange(window_years[0], window_years[0] + TOTAL_WINDOW)):
            continue

        window_df = country_df.loc[window_years[0] : window_years[-1]]
        if window_df[required_columns].isna().any().any():
            continue

        input_years = window_years[:INPUT_WINDOW]
        last_input_year = int(input_years[-1])

        X = window_df.loc[input_years[0] : input_years[-1], feature_columns].to_numpy(dtype=np.float32)

        y_by_sector = {}
        for sector, column in SECTOR_TARGETS.items():
            future_years = [last_input_year + h for h in HORIZONS]
            y_by_sector[sector] = window_df.loc[future_years, column].to_numpy(dtype=np.float32)

        yield last_input_year, X, y_by_sector


def build_sequences(panel: pd.DataFrame, feature_columns: list[str]) -> dict:
    """Meme structure de retour que resilience.build_sequences (arrays
    X_<split>, y_<split>_<sector>, iso3_<split>), mais parametree sur
    feature_columns au lieu des 12 features brutes figees."""
    splits = {"train": [], "val": [], "test": []}
    iso3_by_split = {"train": [], "val": [], "test": []}

    for iso3, country_df in panel.groupby("iso3"):
        for last_input_year, X, y_by_sector in build_country_windows(country_df, feature_columns):
            split = assign_split(last_input_year)
            splits[split].append((X, y_by_sector))
            iso3_by_split[split].append(iso3)

    arrays = {}
    for split, samples in splits.items():
        if samples:
            X_arr = np.stack([s[0] for s in samples])
        else:
            X_arr = np.empty((0, INPUT_WINDOW, len(feature_columns)), dtype=np.float32)
        arrays[f"X_{split}"] = X_arr

        for sector in SECTOR_TARGETS:
            if samples:
                y_arr = np.stack([s[1][sector] for s in samples])
            else:
                y_arr = np.empty((0, len(HORIZONS)), dtype=np.float32)
            arrays[f"y_{split}_{sector}"] = y_arr

        arrays[f"iso3_{split}"] = np.array(iso3_by_split[split])

    return arrays
