"""
Prepare the ND-GAIN country/year panel used to train the resilience LSTM.

Reads the raw ND-GAIN CSVs (large format: ISO3, Name, <year> columns),
reshapes each to long format, merges them into a single country/year panel,
and filters out rows with too much missing data.

Run: python build_dataset.py  (from ai-service/resilience/)
"""

from pathlib import Path

import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
RAW_DIR = BASE_DIR / "data" / "raw"
OUTPUT_PATH = BASE_DIR / "data" / "country_year_panel.csv"

# Row-level filter: drop rows where more than this fraction of indicator
# columns are missing.
MAX_MISSING_RATIO = 0.2

# gain_score is published on a 0-100 scale while every other indicator here
# is on 0-1. Rescale it so all indicators share the same 0-1 range, which
# keeps the multi-task LSTM's shared trunk gradient balanced across heads.
GAIN_SCORE_SCALE = 100.0

# indicator column name -> path to the raw ND-GAIN CSV (large format)
INDICATOR_FILES = {
    "gain_score": RAW_DIR / "resources" / "gain" / "gain.csv",
    "vulnerability_score": RAW_DIR / "resources" / "vulnerability" / "vulnerability.csv",
    "readiness_score": RAW_DIR / "resources" / "readiness" / "readiness.csv",
    "water_score": RAW_DIR / "resources" / "vulnerability" / "water.csv",
    "food_score": RAW_DIR / "resources" / "vulnerability" / "food.csv",
    "health_score": RAW_DIR / "resources" / "vulnerability" / "health.csv",
    "ecosystems_score": RAW_DIR / "resources" / "vulnerability" / "ecosystems.csv",
    "habitat_score": RAW_DIR / "resources" / "vulnerability" / "habitat.csv",
    "infrastructure_score": RAW_DIR / "resources" / "vulnerability" / "infrastructure.csv",
    "economic_score": RAW_DIR / "resources" / "readiness" / "economic.csv",
    "governance_score": RAW_DIR / "resources" / "readiness" / "governance.csv",
    "social_score": RAW_DIR / "resources" / "readiness" / "social.csv",
}

INDICATOR_COLUMNS = list(INDICATOR_FILES.keys())


def load_indicator_long(indicator_name: str, csv_path: Path) -> pd.DataFrame:
    df = pd.read_csv(csv_path)
    year_columns = [c for c in df.columns if c not in ("ISO3", "Name")]

    long_df = df.melt(
        id_vars=["ISO3", "Name"],
        value_vars=year_columns,
        var_name="year",
        value_name=indicator_name,
    )
    long_df = long_df.rename(columns={"ISO3": "iso3", "Name": "country_name"})
    long_df["year"] = long_df["year"].astype(int)

    if indicator_name == "gain_score":
        long_df["gain_score"] = long_df["gain_score"] / GAIN_SCORE_SCALE

    return long_df


def build_panel() -> pd.DataFrame:
    merged = None
    for indicator_name, csv_path in INDICATOR_FILES.items():
        long_df = load_indicator_long(indicator_name, csv_path)
        if merged is None:
            merged = long_df
        else:
            merged = merged.merge(
                long_df.drop(columns=["country_name"]),
                on=["iso3", "year"],
                how="outer",
            )

    merged = merged.sort_values(["iso3", "year"]).reset_index(drop=True)
    return merged


def filter_by_completeness(panel: pd.DataFrame) -> pd.DataFrame:
    missing_ratio = panel[INDICATOR_COLUMNS].isna().mean(axis=1)
    kept = panel[missing_ratio <= MAX_MISSING_RATIO].reset_index(drop=True)
    excluded = panel[missing_ratio > MAX_MISSING_RATIO]
    return kept, excluded


def main() -> None:
    panel = build_panel()
    rows_before = len(panel)

    kept, excluded = filter_by_completeness(panel)
    rows_after = len(kept)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    kept.to_csv(OUTPUT_PATH, index=False)

    excluded_countries = sorted(excluded["iso3"].unique().tolist())

    print("=" * 70)
    print("ND-GAIN country/year panel built")
    print("=" * 70)
    print(f"Output: {OUTPUT_PATH}")
    print(f"Unique countries (kept): {kept['iso3'].nunique()}")
    print(f"Year range (kept): {kept['year'].min()}-{kept['year'].max()}")
    print(f"Rows before filtering: {rows_before}")
    print(f"Rows after filtering (max_missing_ratio={MAX_MISSING_RATIO}): {rows_after}")
    print(f"Rows dropped: {rows_before - rows_after}")
    print(f"Countries with at least one dropped row ({len(excluded_countries)}): {excluded_countries}")

    gain = kept["gain_score"]
    print(f"gain_score after /{GAIN_SCORE_SCALE:.0f} scaling -> min={gain.min():.4f}, max={gain.max():.4f}, mean={gain.mean():.4f}")


if __name__ == "__main__":
    main()
