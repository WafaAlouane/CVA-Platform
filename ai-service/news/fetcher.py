"""Collecte brute (RSS + prix marche). Aucun appel LLM ici (voir summarizer.py).

Chaque source est isolee dans son propre try/except : une source
indisponible est loggee puis ignoree, elle ne doit jamais interrompre les
autres (voir fetch_rss_items) ni faire echouer un cycle de refresh
(voir scheduler.py).
"""
import logging
import re
from datetime import datetime, timezone
from time import mktime
from typing import Optional, TypedDict

import feedparser
import httpx

from .config import settings

logger = logging.getLogger(__name__)


class RawNewsItem(TypedDict):
    title: str
    url: str
    source: str
    published_at: Optional[datetime]
    raw_excerpt: str


def fetch_rss_items() -> list[RawNewsItem]:
    items: list[RawNewsItem] = []
    for feed_url in settings.rss_feeds:
        try:
            items.extend(_fetch_single_feed(feed_url))
        except Exception:
            logger.exception("Echec de collecte RSS pour '%s' - source ignoree", feed_url)
    return items


def _fetch_single_feed(feed_url: str) -> list[RawNewsItem]:
    response = httpx.get(
        feed_url,
        timeout=15,
        follow_redirects=True,
        headers={"User-Agent": settings.rss_user_agent},
    )
    response.raise_for_status()
    parsed = feedparser.parse(response.content)
    source_name = parsed.feed.get("title", feed_url)

    results: list[RawNewsItem] = []
    for entry in parsed.entries[: settings.rss_max_items_per_feed]:
        title = (entry.get("title") or "").strip()
        url = (entry.get("link") or "").strip()
        if not title or not url:
            continue
        results.append(
            RawNewsItem(
                title=title,
                url=url,
                source=source_name,
                published_at=_parse_published(entry),
                raw_excerpt=_strip_html(entry.get("summary", "")),
            )
        )
    return results


def _parse_published(entry) -> Optional[datetime]:
    struct = entry.get("published_parsed") or entry.get("updated_parsed")
    if not struct:
        return None
    return datetime.fromtimestamp(mktime(struct), tz=timezone.utc)


def _strip_html(raw: str) -> str:
    text = re.sub(r"<[^>]+>", " ", raw or "")
    return re.sub(r"\s+", " ", text).strip()[:1000]


def fetch_market_price() -> Optional[float]:
    """Recupere le dernier prix EU ETS (EUA) depuis la source configuree.

    Voir config.market_price_api_url pour le contexte : sans fournisseur
    configure, retourne None (collecte simplement ignoree, jamais bloquant).
    """
    if not settings.market_price_api_url:
        logger.info("market_price_api_url non configure - collecte de prix EU ETS ignoree")
        return None
    try:
        response = httpx.get(settings.market_price_api_url, timeout=10)
        response.raise_for_status()
        payload = response.json()
        return float(payload["price"])
    except Exception:
        logger.exception("Echec de collecte du prix marche EU ETS - ignore")
        return None
