from fastapi import APIRouter

from . import predictor
from .schemas import (
    LatestRealValuesResponse,
    RegionalComparisonResponse,
    ResilienceForecastResponse,
    ScenarioOverrides,
    ScenarioResponse,
)

router = APIRouter(prefix="/resilience", tags=["resilience"])


@router.get("/{iso3}/forecast", response_model=ResilienceForecastResponse, response_model_exclude_none=True)
def get_resilience_forecast(iso3: str) -> dict:
    return predictor.get_forecast(iso3.upper())


@router.get(
    "/{iso3}/regional-comparison",
    response_model=RegionalComparisonResponse,
    response_model_exclude_none=True,
)
def get_regional_comparison(iso3: str) -> dict:
    return predictor.get_regional_comparison(iso3.upper())


@router.post(
    "/{iso3}/scenario",
    response_model=ScenarioResponse,
    response_model_exclude_none=True,
)
def post_scenario(iso3: str, overrides: ScenarioOverrides) -> dict:
    return predictor.get_scenario(iso3.upper(), overrides.dict())


@router.get(
    "/{iso3}/latest-real-values",
    response_model=LatestRealValuesResponse,
    response_model_exclude_none=True,
)
def get_latest_real_values(iso3: str) -> dict:
    return predictor.get_latest_real_values(iso3.upper())
