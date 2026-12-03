# Jeu de donnees demo (soutenance)

> **Ce jeu de donnees est SYNTHETIQUE, genere uniquement pour demontrer la
> capacite de detection du modele en soutenance. Il ne represente aucune
> donnee reelle declaree par un acteur. Resultats a presenter comme tels.**

## Ce que fait `generate_demo_dataset.py`

Genere un fichier SQLite local (`ai-service/scripts/demo_dataset.sqlite`)
simulant 5 a 8 annees de campagnes VALIDATED pour 3-4 flux distincts, avec :

- une tendance realiste par flux (croissance moderee + bruit) ;
- 3-4 `activity_data` par flux et par annee, avec des ventilations SECTOR
  coherentes autour d'une distribution stable (INDUSTRY ~60%, TRANSPORT ~25%,
  BUILDINGS ~15%, +/- bruit) ;
- 2-3 anomalies injectees deliberement pour pouvoir demontrer la detection :
  une deviation de valeur totale de +80% une annee donnee, et une inversion de
  la repartition sectorielle une autre annee.

A chaque generation, un fichier `demo_dataset_anomalies.json` liste
precisement les anomalies injectees (flux, annee, type) pour preparer la
demonstration.

## Isolation vis-a-vis de la production

Ce script est **completement separe du code de production** :

- il n'importe **aucun** module de `ai-service/coherence`, `BackCVA` ou
  `FrontCVA` ;
- il n'ouvre et n'ecrit **que** le fichier SQLite passe en `--output` ;
- il ne lit ni n'ecrit **aucune** variable d'environnement de connexion base
  de donnees, et ne se connecte donc jamais a la base de dev partagee par
  l'equipe (`127.0.0.1:5433`) ni a une base utilisee par BackCVA/FrontCVA.

## Utilisation

```bash
# Generer le dataset par defaut (7 annees, seed=42)
python ai-service/scripts/generate_demo_dataset.py

# Personnaliser
python ai-service/scripts/generate_demo_dataset.py --output demo.sqlite --seed 7 --years 8
```

## Entrainer le modele sur ce dataset

`model_trainer.py` supporte un flag `--train-on-demo` qui redirige
temporairement `data_loader.py` vers ce SQLite, via la variable
d'environnement `AI_SERVICE_DEMO_SQLITE_PATH` (jamais un changement en dur du
chemin de connexion par defaut) :

```bash
python -m coherence.model_trainer --train-on-demo
# ou avec un chemin explicite
python -m coherence.model_trainer --train-on-demo --demo-db-path ai-service/scripts/demo_dataset.sqlite
```

Sans `--train-on-demo`, `model_trainer.py` continue de se connecter a
Postgres (`ai_service_ro`) comme en production : **la configuration par
defaut (`config.py`) n'est jamais modifiee par ce mecanisme.**

## Rappel important pour la soutenance

Les valeurs, tendances et anomalies de ce dataset sont entierement
generees par un generateur pseudo-aleatoire (seed fixe pour la
reproductibilite). Elles ne doivent en aucun cas etre presentees comme des
donnees reelles d'un acteur, d'un secteur ou d'une campagne CVA existante.
Ce dataset sert uniquement a illustrer, de maniere controlee et
reproductible, que le modele detecte bien les anomalies qui y ont ete
injectees.
