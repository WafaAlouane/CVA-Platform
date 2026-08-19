from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

NEWS_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    # Acces LECTURE SEULE a la base CVA Platform (meme utilisateur restreint
    # que coherence/, voir scripts/create_readonly_user.sql). Utilise
    # uniquement pour resoudre le nom -> id des secteurs IPCC lors de la
    # classification des news (voir sector_lookup.py). Le module news/ ne
    # touche jamais au schema metier CVA : son propre contenu vit dans une
    # base SQLite isolee (news_db_path ci-dessous).
    ai_db_host: str = "db"
    ai_db_port: int = 5432
    ai_db_name: str = "cva_platform"
    ai_db_user: str = "ai_service_ro"
    ai_db_password: str = ""

    # Base SQLite locale et isolee pour le contenu editorial (news_item),
    # separee du schema metier CVA (campaigns/activity_data/...) car ce
    # n'est pas une donnee declarative BTR/CCNUCC mais du contenu genere.
    news_db_path: Path = NEWS_DIR / "news.db"

    # Sources RSS publiques et gratuites. Carbon Brief couvre l'actualite
    # climat/carbone au sens large ; IEA n'expose pas de flux RSS public
    # exploitable au moment de l'ecriture de ce module, remplace par le
    # flux presscorner de la Commission europeenne filtre sur le topic
    # CLIMA (source reglementaire officielle et gratuite).
    rss_feeds: list[str] = [
        "https://www.carbonbrief.org/feed/",
        "https://ec.europa.eu/commission/presscorner/api/rss?text=&type=IP&topic=CLIMA",
    ]
    rss_user_agent: str = "Mozilla/5.0 (compatible; CVAPlatformNewsBot/1.0)"
    rss_max_items_per_feed: int = 10

    # Prix EU ETS (EUA) : aucune API JSON publique et gratuite, sans cle et
    # sans blocage anti-bot, n'a ete identifiee de maniere fiable au moment
    # de l'ecriture de ce module (les fournisseurs testes exigent soit une
    # inscription, soit bloquent les requetes automatisees). L'URL reste
    # configurable pour brancher un fournisseur souscrit en production
    # (ICE, EEX, Refinitiv...) ; sans URL configuree, la collecte de prix
    # est simplement ignoree (voir fetcher.fetch_market_price ; jamais
    # bloquant).
    market_price_api_url: str = ""
    market_price_symbol: str = "EUA_EU_ETS"
    market_significant_change_pct: float = 5.0

    # Frequence de rafraichissement par defaut (jamais a chaque requete
    # utilisateur, voir router.get_latest_news qui ne lit que la base).
    fetch_interval_hours: int = 6
    enable_internal_scheduler: bool = False

    # Cle API du LLM de resume/classification (ex. Claude API). Suit le
    # meme pattern Settings(BaseSettings) + .env que coherence/config.py.
    news_llm_api_key: str = ""
    news_llm_model: str = "claude-haiku-4-5-20251001"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore", protected_namespaces=())

    @property
    def cva_database_url(self) -> str:
        return (
            f"postgresql+psycopg2://{self.ai_db_user}:{self.ai_db_password}"
            f"@{self.ai_db_host}:{self.ai_db_port}/{self.ai_db_name}"
        )


settings = Settings()
