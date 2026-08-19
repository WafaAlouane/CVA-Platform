"""
Build sliding-window sequences for the multi-task LSTM from the ND-GAIN
country/year panel produced by build_dataset.py.

Design choice: X keeps gain_score as a feature (in addition to the 11 other
indicators), instead of dropping it. This is simpler to code (no column
juggling) and introduces no leakage: inputs only ever cover years
[t-7 .. t], targets only ever cover years [t+1 .. t+3], so the model never
sees a target value as part of its input.

Run: python build_sequences.py  (from ai-service/resilience/, after
build_dataset.py has produced data/country_year_panel.csv)
"""

from pathlib import Path

import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
PANEL_PATH = BASE_DIR / "data" / "country_year_panel.csv"
OUTPUT_PATH = BASE_DIR / "data" / "sequences.npz"

INPUT_WINDOW = 8
HORIZONS = (1, 2, 3)
TOTAL_WINDOW = INPUT_WINDOW + max(HORIZONS)

TRAIN_MAX_LAST_INPUT_YEAR = 2016
VAL_MIN_LAST_INPUT_YEAR = 2017
VAL_MAX_LAST_INPUT_YEAR = 2018
TEST_MIN_LAST_INPUT_YEAR = 2019

FEATURE_COLUMNS = [
    "gain_score",
    "vulnerability_score",
    "readiness_score",
    "water_score",
    "food_score",
    "health_score",
    "ecosystems_score",
    "habitat_score",
    "infrastructure_score",
    "economic_score",
    "governance_score",
    "social_score",
]

SECTOR_TARGETS = {
    "global": "gain_score",
    "water": "water_score",
    "food": "food_score",
    "health": "health_score",
    "ecosystems": "ecosystems_score",
    "habitat": "habitat_score",
    "infrastructure": "infrastructure_score",
}

REQUIRED_COLUMNS = sorted(set(FEATURE_COLUMNS) | set(SECTOR_TARGETS.values()))


def build_country_windows(country_df: pd.DataFrame):
    """Yield (last_input_year, X, {sector: y}) for every valid window of a
    single country's year-indexed data (consecutive years, no NaNs)."""
    country_df = country_df.set_index("year").sort_index()
    years = country_df.index.to_numpy()

    for start_idx in range(len(years) - TOTAL_WINDOW + 1):
        window_years = years[start_idx : start_idx + TOTAL_WINDOW]

        # must be consecutive years, no gaps
        if not np.array_equal(window_years, np.arange(window_years[0], window_years[0] + TOTAL_WINDOW)):
            continue

        window_df = country_df.loc[window_years[0] : window_years[-1]]
        if window_df[REQUIRED_COLUMNS].isna().any().any():
            continue

        input_years = window_years[:INPUT_WINDOW]
        last_input_year = int(input_years[-1])

        X = window_df.loc[input_years[0] : input_years[-1], FEATURE_COLUMNS].to_numpy(dtype=np.float32)

        y_by_sector = {}
        for sector, column in SECTOR_TARGETS.items():
            future_years = [last_input_year + h for h in HORIZONS]
            y_by_sector[sector] = window_df.loc[future_years, column].to_numpy(dtype=np.float32)

        yield last_input_year, X, y_by_sector


def assign_split(last_input_year: int) -> str:
    if last_input_year <= TRAIN_MAX_LAST_INPUT_YEAR:
        return "train"
    if VAL_MIN_LAST_INPUT_YEAR <= last_input_year <= VAL_MAX_LAST_INPUT_YEAR:
        return "val"
    if last_input_year >= TEST_MIN_LAST_INPUT_YEAR:
        return "test"
    raise ValueError(f"Unassigned last_input_year: {last_input_year}")


def main() -> None:
    panel = pd.read_csv(PANEL_PATH)

    splits = {"train": [], "val": [], "test": []}
    iso3_by_split = {"train": [], "val": [], "test": []}

    for iso3, country_df in panel.groupby("iso3"):
        for last_input_year, X, y_by_sector in build_country_windows(country_df):
            split = assign_split(last_input_year)
            splits[split].append((X, y_by_sector))
            iso3_by_split[split].append(iso3)

    arrays = {}
    for split, samples in splits.items():
        if samples:
            X_arr = np.stack([s[0] for s in samples])
        else:
            X_arr = np.empty((0, INPUT_WINDOW, len(FEATURE_COLUMNS)), dtype=np.float32)
        arrays[f"X_{split}"] = X_arr

        for sector in SECTOR_TARGETS:
            if samples:
                y_arr = np.stack([s[1][sector] for s in samples])
            else:
                y_arr = np.empty((0, len(HORIZONS)), dtype=np.float32)
            arrays[f"y_{split}_{sector}"] = y_arr

        arrays[f"iso3_{split}"] = np.array(iso3_by_split[split])

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    np.savez(OUTPUT_PATH, **arrays)

    print("=" * 70)
    print("Sequences built")
    print("=" * 70)
    print(f"Output: {OUTPUT_PATH}")
    print(f"Feature columns ({len(FEATURE_COLUMNS)}): {FEATURE_COLUMNS}")
    for split in ("train", "val", "test"):
        print(f"{split}: {arrays[f'X_{split}'].shape[0]} sequences")

    tun_train = int((np.array(iso3_by_split["train"]) == "TUN").sum())
    tun_val = int((np.array(iso3_by_split["val"]) == "TUN").sum())
    tun_test = int((np.array(iso3_by_split["test"]) == "TUN").sum())
    print(f"Tunisia (TUN) sequences -> train: {tun_train}, val: {tun_val}, test: {tun_test}")
    if tun_test == 0:
        print("WARNING: Tunisia has no sequences in the test split!")


if __name__ == "__main__":
    main()
