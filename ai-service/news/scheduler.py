"""Orchestration d'un cycle de collecte (fetch RSS + prix -> resume -> stockage).

Declenche soit manuellement (POST /news/refresh), soit par un
@Scheduled Spring Boot cote CVA qui appelle cet endpoint, soit par une
boucle interne optionnelle (enable_internal_scheduler) desactivee par
defaut : la collecte ne doit jamais se declencher a chaque requete
utilisateur (voir router.get_latest_news qui ne fait que lire la base).
"""
import logging
import threading
import time
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from . import fetcher, sector_lookup, signal_detector, summarizer
from .config import settings
from .models import NewsItem, SessionLocal, init_db
from .schemas import RefreshResult

logger = logging.getLogger(__name__)


def refresh_news() -> RefreshResult:
    init_db()
    db: Session = SessionLocal()
    try:
        return _run_refresh(db)
    finally:
        db.close()


def _run_refresh(db: Session) -> RefreshResult:
    sources_failed: list[str] = []
    ipcc_sectors = sector_lookup.load_ipcc_sectors()

    try:
        raw_items = fetcher.fetch_rss_items()
    except Exception:
        logger.exception("Echec inattendu de la collecte RSS globale")
        raw_items = []
        sources_failed.append("rss")

    inserted = 0
    skipped_existing = 0

    market_checked = False
    try:
        price = fetcher.fetch_market_price()
        if price is not None:
            market_checked = True
            is_significant, previous_price, change_pct = signal_detector.check_significant_move(db, price)
            if is_significant:
                inserted += _insert_market_signal(db, price, previous_price, change_pct)
    except Exception:
        logger.exception("Echec inattendu du traitement du prix marche EU ETS")
        sources_failed.append("market_price")

    for raw_item in raw_items:
        if db.query(NewsItem).filter(NewsItem.url == raw_item["url"]).first():
            skipped_existing += 1
            continue

        try:
            result = summarizer.summarize_and_classify(raw_item, ipcc_sectors)
        except Exception:
            logger.exception("Echec du resume/classification pour '%s' - item ignore", raw_item["title"])
            continue

        db.add(
            NewsItem(
                title=raw_item["title"],
                url=raw_item["url"],
                source=raw_item["source"],
                category=result.category,
                ipcc_sector_id=result.ipcc_sector_id,
                summary=result.summary,
                raw_excerpt=raw_item["raw_excerpt"],
                is_significant=False,
                published_at=raw_item["published_at"],
                fetched_at=datetime.now(timezone.utc),
            )
        )
        db.commit()
        inserted += 1

    return RefreshResult(
        fetched=len(raw_items),
        inserted=inserted,
        skipped_existing=skipped_existing,
        sources_failed=sources_failed,
        market_checked=market_checked,
        message=_build_message(inserted, skipped_existing, sources_failed),
    )


def _insert_market_signal(db: Session, price: float, previous_price, change_pct: float) -> int:
    now = datetime.now(timezone.utc)
    db.add(
        NewsItem(
            title=f"Prix EU ETS : variation significative ({change_pct:+.1f}%)",
            url=f"internal://market-price/{now.isoformat()}",
            source="Marche EU ETS",
            category="PRIX_MARCHE",
            ipcc_sector_id=None,
            summary=(
                f"Le prix EUA est passe de {previous_price:.2f} a {price:.2f} EUR/tCO2 "
                f"({change_pct:+.1f}%)."
            ),
            raw_excerpt=None,
            is_significant=True,
            published_at=now,
            fetched_at=now,
        )
    )
    db.commit()
    return 1


def _build_message(inserted: int, skipped_existing: int, sources_failed: list[str]) -> str:
    parts = [f"{inserted} nouvelle(s) news inseree(s)", f"{skipped_existing} deja connue(s)"]
    if sources_failed:
        parts.append(f"sources en echec : {', '.join(sources_failed)}")
    return " - ".join(parts)


def _internal_loop() -> None:
    interval_seconds = settings.fetch_interval_hours * 3600
    while True:
        try:
            refresh_news()
        except Exception:
            logger.exception("Echec inattendu du cycle de rafraichissement interne")
        time.sleep(interval_seconds)


def start_internal_scheduler_if_enabled() -> None:
    """A appeler au demarrage de l'app si NEWS_ENABLE_INTERNAL_SCHEDULER=true.

    Desactive par defaut : en production, le declenchement recommande est
    le @Scheduled Spring Boot cote CVA qui appelle POST /news/refresh.
    """
    if not settings.enable_internal_scheduler:
        return
    thread = threading.Thread(target=_internal_loop, daemon=True)
    thread.start()
    logger.info("Scheduler interne news demarre (intervalle=%sh)", settings.fetch_interval_hours)
