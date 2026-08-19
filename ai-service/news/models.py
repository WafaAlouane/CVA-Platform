"""Schema SQLite isole pour le contenu editorial du widget News carbone.

Cette base ne fait jamais partie du schema metier CVA (Postgres) : voir la
justification dans config.py (news_db_path). Cree via Base.metadata.create_all
au premier acces (voir init_db()) ; le schema equivalent est documente pour
reference dans migrations/001_create_news_schema.sql.
"""
from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from .config import settings

Base = declarative_base()


class NewsItem(Base):
    __tablename__ = "news_item"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(500), nullable=False)
    url = Column(String(1000), nullable=False, unique=True)
    source = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False, default="AUTRE")
    ipcc_sector_id = Column(Integer, nullable=True)
    summary = Column(Text, nullable=True)
    raw_excerpt = Column(Text, nullable=True)
    is_significant = Column(Boolean, nullable=False, default=False)
    published_at = Column(DateTime, nullable=True)
    fetched_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class MarketPricePoint(Base):
    """Historique minimal des releves de prix, utilise pour detecter les
    variations significatives d'un cycle de collecte a l'autre (voir
    signal_detector.py)."""

    __tablename__ = "market_price_point"

    id = Column(Integer, primary_key=True, autoincrement=True)
    symbol = Column(String(50), nullable=False)
    price = Column(Float, nullable=False)
    collected_at = Column(DateTime, nullable=False, default=datetime.utcnow)


engine = create_engine(
    f"sqlite:///{settings.news_db_path}",
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
