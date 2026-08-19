# CVA AI Service - controle de coherence

Service FastAPI independant (ai-service/), en LECTURE SEULE sur la base
PostgreSQL de CVA Platform. Ne modifie ni le schema ni le code de
BackCVA/FrontCVA.

## Endpoint

`POST /coherence/check` - body `{ "activity_data_id": <int> }`

Deux angles d'analyse, distincts et explicables :
- `temporal_anomaly` : Isolation Forest sur l'historique `value_l0` du flux
  (modele dedie si >= 5 annees VALIDATED, sinon fallback par `ipcc_sector_id`,
  sinon confidence `LOW`).
- `distribution_anomaly` : RandomForestRegressor prevoyant le `percentage`
  attendu par `(flux_id, activity_sector_id)` pour la ventilation L2.

## Lancer en local (sans Docker)

    cd ai-service
    python -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt
    copy .env.example .env
    # ajuster AI_DB_PASSWORD dans .env apres avoir cree l'utilisateur (voir plus bas)
    uvicorn main:app --reload --port 8001

## Utilisateur DB en lecture seule

Voir `scripts/create_readonly_user.sql` - a executer manuellement (pas une
migration Flyway).

## Entrainer les modeles (offline, manuel)

    python -m coherence.model_trainer

Genere `coherence/models/temporal_anomaly.pkl` et
`coherence/models/distribution_anomaly.pkl`. A relancer apres chaque nouvelle
campagne validee pour rafraichir l'historique appris.

## Docker

    docker compose up -d ai-service   # dev, depuis la racine du repo

Le service n'est expose publiquement qu'en dev (`docker-compose.yml`). En
prod (`deploy/docker-compose.server.yml`), il reste interne au reseau
`cva-internal` - seul le gateway nginx pourra le router plus tard si besoin.
