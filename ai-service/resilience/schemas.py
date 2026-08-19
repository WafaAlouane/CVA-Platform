from typing import Dict, Literal, Optional

from pydantic import BaseModel, confloat


class SectorForecast(BaseModel):
    t1: float
    t2: float
    t3: float


class ResilienceForecastResponse(BaseModel):
    iso3: str
    unavailable: bool = False
    message: Optional[str] = None
    confidence: Optional[Literal["HIGH", "MEDIUM", "LOW"]] = None
    years_available: int
    forecast: Optional[Dict[str, SectorForecast]] = None


class GroupAverages(BaseModel):
    name: str
    countries_included_count: int
    countries_excluded: list
    averages: Optional[Dict[str, float]] = None


class RegionalComparisonResponse(BaseModel):
    iso3: str
    year: int
    unavailable: bool = False
    message: Optional[str] = None
    country: Optional[Dict[str, float]] = None
    region: Optional[GroupAverages] = None
    world: Optional[GroupAverages] = None


class ScenarioOverrides(BaseModel):
    """
    The 8 fields a user can adjust in the scenario simulator. Any field left
    unset (None) keeps its true historical value for the most recent year -
    never replaced by an arbitrary default.
    """
    water_score: Optional[confloat(ge=0, le=1)] = None
    food_score: Optional[confloat(ge=0, le=1)] = None
    health_score: Optional[confloat(ge=0, le=1)] = None
    ecosystems_score: Optional[confloat(ge=0, le=1)] = None
    habitat_score: Optional[confloat(ge=0, le=1)] = None
    infrastructure_score: Optional[confloat(ge=0, le=1)] = None
    gain_score: Optional[confloat(ge=0, le=1)] = None
    readiness_score: Optional[confloat(ge=0, le=1)] = None


class OverrideApplied(BaseModel):
    from_value: float
    to_value: float


class ScenarioResponse(BaseModel):
    iso3: str
    unavailable: bool = False
    message: Optional[str] = None
    confidence: Optional[Literal["HIGH", "MEDIUM", "LOW"]] = None
    years_available: int
    forecast: Optional[Dict[str, SectorForecast]] = None
    baseline_forecast: Optional[Dict[str, SectorForecast]] = None
    overrides_applied: Optional[Dict[str, OverrideApplied]] = None


class LatestRealValuesResponse(BaseModel):
    iso3: str
    unavailable: bool = False
    message: Optional[str] = None
    year: Optional[int] = None
    values: Optional[Dict[str, float]] = None
