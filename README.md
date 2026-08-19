# CVA Platform

Plateforme de suivi de l'inventaire des gaz à effet de serre (IGES) et de résilience climatique — Tunisie.

CVA Platform permet de collecter et valider des données d'activité par secteur IPCC, territoire et campagne, avec un contrôle de cohérence assisté par IA, un module de résilience climatique, une veille média carbone, des exports réglementaires (Excel, PDF, CSV) et un tableau de bord cartographique.

## Architecture

Le projet est composé de trois services indépendants, orchestrés via Docker Compose et partageant une base PostgreSQL unique :

```
                    ┌─────────────┐
                    │  FrontCVA   │  Angular 15 (Nebular/ngx-admin)
                    │  (port 80)  │  Dashboard, cartographie, formulaires
                    └──────┬──────┘
                           │ /api
                    ┌──────▼──────┐
                    │  BackCVA    │  Spring Boot 3 / Java 17
                    │ (port 8082) │  API métier, auth JWT, exports, n8n
                    └──────┬──────┘
                 ┌─────────┼─────────┐
          ┌──────▼──────┐  │  ┌──────▼──────┐
          │ ai-service  │  │  │  PostgreSQL  │
          │ (port 8001) │◄─┴──┤  + PostGIS   │
          │ FastAPI /   │     │ (port 5432)  │
          │ scikit-learn│     └──────────────┘
          └─────────────┘
     lecture seule sur la base, jamais exposé
     publiquement en production
```

| Service | Stack | Rôle |
|---|---|---|
| `FrontCVA/` | Angular 15, TypeScript, RxJS, Leaflet | Interface web (dashboard, saisie, cartographie, administration) |
| `BackCVA/` | Spring Boot 3.3.1, Java 17, PostgreSQL, Flyway, JWT | API métier, authentification, persistance, exports (Excel/PDF/CSV), orchestration IA et n8n |
| `ai-service/` | Python, FastAPI, scikit-learn, pandas | Détection d'anomalies (Isolation Forest, RandomForest), prévision de résilience, veille carbone (Anthropic Claude) |
| `deploy/` | docker-compose, nginx | Déploiement conteneurisé de production |

## Prérequis

- Docker et Docker Compose (voie recommandée), **ou** pour un développement service par service :
  - Java 17 + Maven
  - Node.js 18 + npm
  - Python 3.11+
  - PostgreSQL 16 avec l'extension PostGIS

## Démarrage rapide (Docker Compose)

```bash
git clone https://github.com/WafaAlouane/CVA-Platform.git
cd CVA-Platform
cp .env.example .env
# éditer .env : définir POSTGRES_PASSWORD et JWT_SECRET (voir "Variables d'environnement" ci-dessous)
docker compose up -d
```

- Frontend : http://localhost
- API backend : http://localhost:8082/api
- Documentation API (Swagger) : http://localhost:8082/api/swagger-ui.html
- Service IA (interne, exposé en dev uniquement) : http://localhost:8001

Les migrations Flyway (`BackCVA/src/main/resources/db/migration`) s'appliquent automatiquement au démarrage du backend.

## Démarrage en local (sans Docker)

### 1. Base de données

Créer une base PostgreSQL avec l'extension PostGIS, nommée `cva_platform`.

### 2. Backend (`BackCVA/`)

```bash
cd BackCVA
cp .env.example .env   # définir les variables (voir ci-dessous)
mvn spring-boot:run
```

Le backend démarre sur le port `8082` et applique les migrations Flyway automatiquement.

### 3. Frontend (`FrontCVA/`)

```bash
cd FrontCVA
npm install --legacy-peer-deps
npm start
```

Le frontend démarre sur le port `4200` et cible l'API sur `http://localhost:8082/api` (voir `src/environments/environment.ts`).

### 4. Service IA (`ai-service/`)

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate       # Windows — sous macOS/Linux : source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# créer l'utilisateur PostgreSQL en lecture seule (voir scripts/create_readonly_user.sql)
uvicorn main:app --reload --port 8001
```

Le service IA nécessite un utilisateur PostgreSQL dédié en **lecture seule** (`ai_service_ro`) — voir `ai-service/scripts/create_readonly_user.sql` et `ai-service/README.md` pour le détail (entraînement des modèles, endpoints).

## Variables d'environnement principales

| Variable | Où | Description |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | `.env` racine | Identifiants de la base PostgreSQL |
| `JWT_SECRET` | `.env` racine | Secret de signature JWT — obligatoire en production, chaîne aléatoire d'au moins 32 caractères (`openssl rand -base64 32`) |
| `CORS_ALLOWED_ORIGINS` | `.env` racine | Origines autorisées en production |
| `AI_DB_USER` / `AI_DB_PASSWORD` | `ai-service/.env` | Identifiants du compte PostgreSQL en lecture seule dédié au service IA |
| `NEWS_LLM_API_KEY` | `ai-service/.env` | Clé API Anthropic Claude pour le résumé des actualités (module `news/`) — optionnelle, fallback par mots-clés si absente |
| `N8N_ENABLED` / `N8N_*_WEBHOOK_URL` | `BackCVA` | Activation et URLs des webhooks n8n (escalade de validation, génération de rapport) |

**Ne jamais committer un fichier `.env` avec de vraies valeurs** — seuls les fichiers `.env.example` doivent être versionnés.

## Structure du dépôt

```
cva-platform/
├── BackCVA/           # API Spring Boot
│   └── src/main/java/tn/cva/platform/
│       ├── controller/    # Endpoints REST
│       ├── service/       # Logique métier
│       ├── repository/    # Accès données (Spring Data JPA)
│       ├── domain/        # Entités JPA
│       ├── dto/           # Objets de transfert
│       ├── security/      # JWT, filtres, config Spring Security
│       ├── coherence/     # Client vers ai-service (contrôle de cohérence)
│       ├── resilience/    # Client vers ai-service (résilience)
│       ├── news/          # Client vers ai-service (veille carbone)
│       └── n8n/           # Webhooks n8n
│   └── src/main/resources/db/migration/   # Migrations Flyway versionnées
├── FrontCVA/           # Interface Angular
│   └── src/app/
│       ├── @core/          # Services, guards, intercepteurs, modèles
│       ├── @theme/         # Composants et layout partagés
│       └── pages/          # Écrans (dashboard, référentiels, résilience, SIG, ...)
├── ai-service/          # Microservice IA (FastAPI)
│   ├── coherence/           # Détection d'anomalies (Isolation Forest, RandomForest)
│   ├── resilience/          # Prévision de résilience
│   ├── news/                # Veille carbone (résumé LLM)
│   └── model_evaluation/    # Scripts de comparaison/validation des modèles
├── deploy/              # Configuration de déploiement (docker-compose, nginx)
└── docker-compose.yml   # Orchestration de développement
```
