"""Resolution nom -> id des secteurs IPCC, en LECTURE SEULE sur la base CVA.

Meme principe que coherence/data_loader.py : jamais d'ecriture, utilisateur
Postgres restreint au SELECT. Isole ici pour que news/ reste independant du
module coherence/.
"""
import logging
from functools import lru_cache

from sqlalchemy import create_engine, text

from .config import settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _engine():
    return create_engine(settings.cva_database_url, pool_pre_ping=True)


def load_ipcc_sectors() -> dict[str, int]:
    """Charge {nom_secteur: id} depuis ipcc_sectors (table CVA, lecture seule).

    Renvoie un dictionnaire vide si la base est inaccessible : la
    classification sectorielle des news est alors simplement desactivee
    pour ce cycle (jamais bloquant, voir summarizer.py).
    """
    try:
        with _engine().connect() as conn:
            rows = conn.execute(text("SELECT id, name FROM ipcc_sectors WHERE active = true")).mappings().all()
        return {row["name"]: row["id"] for row in rows}
    except Exception:
        logger.warning(
            "Impossible de charger les secteurs IPCC depuis la base CVA - "
            "classification sectorielle desactivee pour ce cycle",
            exc_info=True,
        )
        return {}
