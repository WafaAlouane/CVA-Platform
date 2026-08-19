from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict

Category = Literal["PRIX_MARCHE", "REGLEMENTATION", "RAPPORT_SCIENTIFIQUE", "AUTRE"]


class NewsItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    url: str
    source: str
    category: Category
    ipcc_sector_id: Optional[int] = None
    summary: Optional[str] = None
    is_significant: bool
    published_at: Optional[datetime] = None
    fetched_at: datetime


class NewsListResponse(BaseModel):
    items: list[NewsItemOut]
    count: int


class RefreshResult(BaseModel):
    fetched: int
    inserted: int
    skipped_existing: int
    sources_failed: list[str]
    market_checked: bool
    message: str
