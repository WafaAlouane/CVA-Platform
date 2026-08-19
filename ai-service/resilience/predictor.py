"""
Serve country-level resilience forecasts from the trained multi-task LSTM.

The Keras model is loaded once at import time (module-level singleton) since,
unlike the sklearn/joblib artifacts used by the coherence module, reloading a
Keras model on every request would be far too expensive.

gain_score in data/country_year_panel.csv is already rescaled to 0-1 by
build_dataset.py (see GAIN_SCORE_SCALE there) - no additional normalization
is applied here, we just read the panel as-is.
"""

import logging
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd
from tensorflow import keras

from .build_sequences import FEATURE_COLUMNS, INPUT_WINDOW, SECTOR_TARGETS

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
PANEL_PATH = BASE_DIR / "data" / "country_year_panel.csv"
MODEL_PATH = BASE_DIR / "models" / "resilience_lstm_v2.keras"

TARGETS = list(SECTOR_TARGETS.keys())
HORIZON_KEYS = ["t1", "t2", "t3"]

MIN_YEARS_REQUIRED = INPUT_WINDOW  # 8
HIGH_CONFIDENCE_MIN_YEARS = 20
MEDIUM_CONFIDENCE_MIN_YEARS = 10

# North Africa comparison group for the regional-comparison endpoint.
REGION_NAME = "Afrique du Nord"
REGION_ISO3 = ["DZA", "MAR", "LBY", "EGY", "TUN"]

# target name -> country_year_panel.csv column (global + 6 vulnerability sectors)
COMPARISON_COLUMNS = SECTOR_TARGETS

# The 8 fields the scenario simulator lets a user override, all real
# country_year_panel.csv column names.
SCENARIO_OVERRIDE_FIELDS = [
    "water_score",
    "food_score",
    "health_score",
    "ecosystems_score",
    "habitat_score",
    "infrastructure_score",
    "gain_score",
    "readiness_score",
]

# vulnerability_score is always derived, never received as an override.
SECTOR_SCORE_COLUMNS = [
    "water_score",
    "food_score",
    "health_score",
    "ecosystems_score",
    "habitat_score",
    "infrastructure_score",
]

logger.info("Loading resilience LSTM from %s", MODEL_PATH)
_model = keras.models.load_model(MODEL_PATH)


@lru_cache(maxsize=1)
def _load_panel() -> pd.DataFrame:
    return pd.read_csv(PANEL_PATH)


def _confidence_for(years_available: int) -> str:
    if years_available >= HIGH_CONFIDENCE_MIN_YEARS:
        return "HIGH"
    if years_available >= MEDIUM_CONFIDENCE_MIN_YEARS:
        return "MEDIUM"
    return "LOW"


def _unavailable(iso3: str, years_available: int, message: str) -> dict:
    return {
        "iso3": iso3,
        "unavailable": True,
        "years_available": years_available,
        "message": message,
    }


def get_forecast(iso3: str) -> dict:
    panel = _load_panel()
    country_df = panel[panel["iso3"] == iso3].sort_values("year")
    years_available = len(country_df)

    if years_available < MIN_YEARS_REQUIRED:
        return _unavailable(
            iso3,
            years_available,
            f"Donnees insuffisantes : {years_available} annees disponibles, "
            f"{MIN_YEARS_REQUIRED} minimum requises",
        )

    window_df = country_df.tail(INPUT_WINDOW)
    years = window_df["year"].to_numpy()
    is_consecutive = bool(np.array_equal(years, np.arange(years[0], years[0] + INPUT_WINDOW)))
    has_no_nan = not window_df[FEATURE_COLUMNS].isna().any().any()

    if not is_consecutive or not has_no_nan:
        return _unavailable(
            iso3,
            years_available,
            "Donnees insuffisantes : les 8 dernieres annees disponibles ne sont "
            "pas consecutives ou contiennent des valeurs manquantes",
        )

    X = window_df[FEATURE_COLUMNS].to_numpy(dtype=np.float32).reshape(1, INPUT_WINDOW, len(FEATURE_COLUMNS))
    raw_predictions = _model.predict(X, verbose=0)

    forecast = {
        target: {horizon: float(raw_predictions[target][0][i]) for i, horizon in enumerate(HORIZON_KEYS)}
        for target in TARGETS
    }

    return {
        "iso3": iso3,
        "unavailable": False,
        "confidence": _confidence_for(years_available),
        "years_available": years_available,
        "forecast": forecast,
    }


def _group_averages(panel: pd.DataFrame, year: int, name: str, iso3_list: list) -> dict:
    year_rows = panel[(panel["iso3"].isin(iso3_list)) & (panel["year"] == year)]
    included = sorted(year_rows["iso3"].unique().tolist())
    excluded = sorted(set(iso3_list) - set(included))

    if not included:
        return {
            "name": name,
            "countries_included_count": 0,
            "countries_excluded": excluded,
            "averages": None,
        }

    averages = {
        target: float(year_rows[column].mean())
        for target, column in COMPARISON_COLUMNS.items()
        if not year_rows[column].isna().all()
    }

    return {
        "name": name,
        "countries_included_count": len(included),
        "countries_excluded": excluded,
        "averages": averages,
    }


def get_regional_comparison(iso3: str) -> dict:
    """
    Compares one country's latest-year ND-GAIN scores against the North
    Africa group average and the world average, all computed live from
    country_year_panel.csv. Countries missing data for the chosen year are
    excluded from the relevant average and listed explicitly - never
    substituted with a fabricated value.
    """
    panel = _load_panel()
    year = int(panel["year"].max())

    country_rows = panel[(panel["iso3"] == iso3) & (panel["year"] == year)]
    if country_rows.empty:
        return {
            "iso3": iso3,
            "year": year,
            "unavailable": True,
            "message": f"Aucune donnee disponible pour {iso3} en {year}",
        }

    country_row = country_rows.iloc[0]
    country_averages = {
        target: float(country_row[column])
        for target, column in COMPARISON_COLUMNS.items()
        if pd.notna(country_row[column])
    }

    region = _group_averages(panel, year, REGION_NAME, REGION_ISO3)
    world_iso3_list = panel["iso3"].unique().tolist()
    world = _group_averages(panel, year, "Monde", world_iso3_list)

    return {
        "iso3": iso3,
        "year": year,
        "unavailable": False,
        "country": country_averages,
        "region": region,
        "world": world,
    }


def _get_valid_window(iso3: str):
    """
    Shared validity logic with get_forecast(): returns (window_df,
    years_available) on success, or (None, years_available, message) on
    failure. window_df is a fresh copy safe to mutate.
    """
    panel = _load_panel()
    country_df = panel[panel["iso3"] == iso3].sort_values("year")
    years_available = len(country_df)

    if years_available < MIN_YEARS_REQUIRED:
        return None, years_available, (
            f"Donnees insuffisantes : {years_available} annees disponibles, "
            f"{MIN_YEARS_REQUIRED} minimum requises"
        )

    window_df = country_df.tail(INPUT_WINDOW).copy()
    years = window_df["year"].to_numpy()
    is_consecutive = bool(np.array_equal(years, np.arange(years[0], years[0] + INPUT_WINDOW)))
    has_no_nan = not window_df[FEATURE_COLUMNS].isna().any().any()

    if not is_consecutive or not has_no_nan:
        return None, years_available, (
            "Donnees insuffisantes : les 8 dernieres annees disponibles ne sont "
            "pas consecutives ou contiennent des valeurs manquantes"
        )

    return window_df, years_available, None


def build_scenario_sequence(iso3: str, overrides: dict):
    """
    Builds the (8, 12) scenario input sequence: the 7 real historical years
    unchanged, plus the most recent year with the given overrides applied on
    top of its true historical values. vulnerability_score on that last year
    is always recomputed as the mean of the 6 sector scores post-override -
    never received as an override itself. economic_score / governance_score /
    social_score are never touched, on any year.

    Returns (X, years_available, overrides_applied, error_message). On
    failure X is None and error_message explains why.
    """
    window_df, years_available, error = _get_valid_window(iso3)
    if window_df is None:
        return None, years_available, None, error

    last_idx = window_df.index[-1]
    overrides_applied = {}

    for field in SCENARIO_OVERRIDE_FIELDS:
        value = overrides.get(field)
        if value is None:
            continue
        true_value = float(window_df.at[last_idx, field])
        window_df.at[last_idx, field] = value
        if abs(float(value) - true_value) > 1e-9:
            overrides_applied[field] = {"from_value": true_value, "to_value": float(value)}

    window_df.at[last_idx, "vulnerability_score"] = float(
        window_df.loc[last_idx, SECTOR_SCORE_COLUMNS].mean()
    )

    X = window_df[FEATURE_COLUMNS].to_numpy(dtype=np.float32).reshape(1, INPUT_WINDOW, len(FEATURE_COLUMNS))
    return X, years_available, overrides_applied, None


def get_scenario(iso3: str, overrides: dict) -> dict:
    baseline = get_forecast(iso3)
    if baseline.get("unavailable"):
        return baseline

    X, years_available, overrides_applied, error = build_scenario_sequence(iso3, overrides)
    if X is None:
        return _unavailable(iso3, years_available, error)

    raw_predictions = _model.predict(X, verbose=0)
    forecast = {
        target: {horizon: float(raw_predictions[target][0][i]) for i, horizon in enumerate(HORIZON_KEYS)}
        for target in TARGETS
    }

    return {
        "iso3": iso3,
        "unavailable": False,
        "confidence": baseline["confidence"],
        "years_available": years_available,
        "forecast": forecast,
        "baseline_forecast": baseline["forecast"],
        "overrides_applied": overrides_applied,
    }


def get_latest_real_values(iso3: str) -> dict:
    panel = _load_panel()
    country_df = panel[panel["iso3"] == iso3].sort_values("year")
    if country_df.empty:
        return {
            "iso3": iso3,
            "unavailable": True,
            "message": f"Aucune donnee disponible pour {iso3}",
        }

    last_row = country_df.iloc[-1]
    values = {
        field: float(last_row[field])
        for field in SCENARIO_OVERRIDE_FIELDS
        if pd.notna(last_row[field])
    }

    return {
        "iso3": iso3,
        "unavailable": False,
        "year": int(last_row["year"]),
        "values": values,
    }
