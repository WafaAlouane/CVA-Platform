-- Schema de reference pour la base SQLite isolee du module news/
-- (ai-service/news/news.db). Cree automatiquement au demarrage par
-- SQLAlchemy (voir models.init_db()) - ce fichier documente le schema
-- pour les operations/audit, il n'est pas execute par l'application.
--
-- Volontairement separe du schema metier CVA (Postgres) : ce n'est pas
-- une donnee declarative BTR/CCNUCC mais du contenu editorial genere.

CREATE TABLE IF NOT EXISTS news_item (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title VARCHAR(500) NOT NULL,
    url VARCHAR(1000) NOT NULL UNIQUE,
    source VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'AUTRE',
    ipcc_sector_id INTEGER,
    summary TEXT,
    raw_excerpt TEXT,
    is_significant BOOLEAN NOT NULL DEFAULT 0,
    published_at DATETIME,
    fetched_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS market_price_point (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol VARCHAR(50) NOT NULL,
    price FLOAT NOT NULL,
    collected_at DATETIME NOT NULL
);
