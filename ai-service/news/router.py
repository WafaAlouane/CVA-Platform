from fastapi import APIRouter

from .models import NewsItem, SessionLocal, init_db
from .scheduler import refresh_news
from .schemas import NewsItemOut, NewsListResponse, RefreshResult

router = APIRouter(prefix="/news", tags=["news"])


@router.get("/latest", response_model=NewsListResponse)
def get_latest_news(limit: int = 10) -> NewsListResponse:
    """Retourne les news deja en base (jamais de fetch live synchrone)."""
    init_db()
    db = SessionLocal()
    try:
        items = (
            db.query(NewsItem)
            .order_by(
                NewsItem.is_significant.desc(),
                NewsItem.published_at.desc(),
                NewsItem.fetched_at.desc(),
            )
            .limit(limit)
            .all()
        )
        return NewsListResponse(items=[NewsItemOut.model_validate(i) for i in items], count=len(items))
    finally:
        db.close()


@router.post("/refresh", response_model=RefreshResult)
def trigger_refresh() -> RefreshResult:
    """Declenche un cycle de collecte manuel (appelable par un
    @Scheduled Spring Boot cote CVA)."""
    return refresh_news()
