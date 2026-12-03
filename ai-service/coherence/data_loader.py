"""Acces LECTURE SEULE a la base CVA Platform.

Ce module ne fait jamais d'INSERT/UPDATE/DELETE et ne modifie aucun schema.
Il est concu pour tourner avec un utilisateur PostgreSQL restreint au SELECT
(voir scripts/create_readonly_user.sql).
"""
import os
from functools import lru_cache
from typing import Optional

import pandas as pd
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine

from .config import settings

# Variable d'environnement lue uniquement en mode demo (--train-on-demo dans
# model_trainer.py). Le comportement par defaut (Postgres/ai_service_ro) n'est
# jamais modifie en dur : voir scripts/generate_demo_dataset.py et README_DEMO.md.
DEMO_SQLITE_ENV_VAR = "AI_SERVICE_DEMO_SQLITE_PATH"


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    demo_sqlite_path = os.environ.get(DEMO_SQLITE_ENV_VAR)
    if demo_sqlite_path:
        return create_engine(f"sqlite:///{demo_sqlite_path}")
    return create_engine(settings.database_url, pool_pre_ping=True)


def fetch_activity_data(activity_data_id: int) -> Optional[dict]:
    """Charge une donnee d'activite avec son flux et l'annee de campagne."""
    query = text(
        """
        SELECT ad.id, ad.flux_id, ad.value_l0, ad.status,
               c.year, f.ipcc_sector_id, f.code AS flux_code
        FROM activity_data ad
        JOIN campaigns c ON ad.campaign_id = c.id
        JOIN flux f ON ad.flux_id = f.id
        WHERE ad.id = :id
        """
    )
    with get_engine().connect() as conn:
        row = conn.execute(query, {"id": activity_data_id}).mappings().first()
    return dict(row) if row else None


def fetch_sector_ventilations_for_activity(activity_data_id: int) -> pd.DataFrame:
    """Lignes de ventilation L2 (dimension=SECTOR) declarees pour une donnee d'activite."""
    query = text(
        """
        SELECT vl.activity_sector_id, asec.code AS activity_sector_code, vl.percentage
        FROM ventilation_lines vl
        JOIN activity_sectors asec ON vl.activity_sector_id = asec.id
        WHERE vl.activity_data_id = :id AND vl.dimension = 'SECTOR'
        """
    )
    with get_engine().connect() as conn:
        return pd.read_sql(query, conn, params={"id": activity_data_id})


def fetch_validated_flux_history() -> pd.DataFrame:
    """Historique des value_l0 VALIDATED par flux, a travers les annees de campagne.

    Utilise pour entrainer le modele d'anomalie temporelle (angle 1).
    """
    query = text(
        """
        SELECT ad.flux_id, f.ipcc_sector_id, c.year, ad.value_l0
        FROM activity_data ad
        JOIN campaigns c ON ad.campaign_id = c.id
        JOIN flux f ON ad.flux_id = f.id
        WHERE ad.status = 'VALIDATED'
        ORDER BY ad.flux_id, c.year
        """
    )
    with get_engine().connect() as conn:
        return pd.read_sql(query, conn)


def fetch_validated_sector_ventilation_history() -> pd.DataFrame:
    """Historique des pourcentages de ventilation L2 (SECTOR) VALIDATED, par flux/secteur.

    Utilise pour entrainer le modele d'anomalie de repartition (angle 2).
    """
    query = text(
        """
        SELECT ad.flux_id, vl.activity_sector_id, asec.code AS activity_sector_code,
               vl.percentage, c.year
        FROM ventilation_lines vl
        JOIN activity_data ad ON vl.activity_data_id = ad.id
        JOIN campaigns c ON ad.campaign_id = c.id
        JOIN activity_sectors asec ON vl.activity_sector_id = asec.id
        WHERE vl.dimension = 'SECTOR' AND ad.status = 'VALIDATED'
        ORDER BY ad.flux_id, asec.code, c.year
        """
    )
    with get_engine().connect() as conn:
        return pd.read_sql(query, conn)
