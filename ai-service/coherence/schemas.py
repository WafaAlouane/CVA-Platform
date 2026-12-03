from typing import Literal, Optional

from pydantic import BaseModel


class CoherenceCheckRequest(BaseModel):
    activity_data_id: int


class TemporalAnomalyResult(BaseModel):
    is_anomaly: bool
    score: Optional[float] = None
    expected_value: Optional[float] = None
    expected_range: Optional[tuple[float, float]] = None
    confidence: Literal["HIGH", "MEDIUM", "LOW"]


class DistributionDetail(BaseModel):
    activity_sector_code: str
    declared_pct: float
    expected_pct: float
    deviation: float


class DistributionAnomalyResult(BaseModel):
    is_anomaly: bool
    details: list[DistributionDetail] = []


class CoherenceCheckResponse(BaseModel):
    activity_data_id: int
    temporal_anomaly: TemporalAnomalyResult
    distribution_anomaly: DistributionAnomalyResult
    message: str
