"""Detection de signal fort sur le prix marche EU ETS.

Compare chaque nouveau releve au dernier point connu (table
market_price_point, base SQLite isolee de news/). Une variation superieure
au seuil configure declenche is_significant=true sur le news_item genere
par scheduler.py.
"""
import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy.orm import Session

from .config import settings
from .models import MarketPricePoint

logger = logging.getLogger(__name__)


def check_significant_move(db: Session, price: float) -> tuple[bool, Optional[float], float]:
    """Enregistre `price` et le compare au releve precedent.

    Retourne (is_significant, previous_price, change_pct). Le tout premier
    releve n'a pas de reference : il n'est jamais considere comme
    significatif.
    """
    last = (
        db.query(MarketPricePoint)
        .filter(MarketPricePoint.symbol == settings.market_price_symbol)
        .order_by(MarketPricePoint.collected_at.desc())
        .first()
    )

    db.add(
        MarketPricePoint(
            symbol=settings.market_price_symbol,
            price=price,
            collected_at=datetime.now(timezone.utc),
        )
    )
    db.commit()

    if last is None or last.price == 0:
        return False, None, 0.0

    change_pct = (price - last.price) / abs(last.price) * 100
    is_significant = abs(change_pct) >= settings.market_significant_change_pct
    if is_significant:
        logger.info(
            "Variation significative du prix EU ETS: %.2f -> %.2f (%.1f%%)",
            last.price, price, change_pct,
        )
    return is_significant, last.price, change_pct
