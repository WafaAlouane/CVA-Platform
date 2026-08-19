#!/usr/bin/env python3
"""Genere un jeu de donnees SQLite 100% synthetique pour demontrer, en soutenance,
la capacite du modele de coherence (ai-service/coherence) a detecter des anomalies.

ATTENTION - PORTEE DE CE SCRIPT :
  - Ce script est totalement autonome et n'importe AUCUN module de production
    (ni ai-service/coherence, ni BackCVA, ni FrontCVA).
  - Il n'ouvre et n'ecrit QUE le fichier SQLite local passe via --output.
  - Il ne se connecte JAMAIS a une base Postgres, ni a 127.0.0.1:5433, ni a
    aucune base partagee par l'equipe. Aucune variable d'environnement de
    connexion DB n'est lue ni ecrite par ce script.

Usage:
    python ai-service/scripts/generate_demo_dataset.py
    python ai-service/scripts/generate_demo_dataset.py --output demo.sqlite --seed 7 --years 6

Le schema genere reproduit uniquement les tables/colonnes lues par
coherence/data_loader.py (fetch_validated_flux_history et
fetch_validated_sector_ventilation_history), afin de pouvoir etre utilise via
`python -m coherence.model_trainer --train-on-demo`.
"""
import argparse
import json
import random
import sqlite3
from pathlib import Path

DEFAULT_OUTPUT = Path(__file__).resolve().parent / "demo_dataset.sqlite"
DEFAULT_MANIFEST = Path(__file__).resolve().parent / "demo_dataset_anomalies.json"

SECTORS = [
    (1, "INDUSTRY", 0.60),
    (2, "TRANSPORT", 0.25),
    (3, "BUILDINGS", 0.15),
]

FLUX_DEFINITIONS = [
    {"code": "FLUX_ENERGIE_INDUSTRIE", "ipcc_sector_id": 1, "base_value": 4200.0, "growth": 0.04},
    {"code": "FLUX_TRANSPORT_ROUTIER", "ipcc_sector_id": 2, "base_value": 2600.0, "growth": 0.03},
    {"code": "FLUX_BATIMENT_RESIDENTIEL", "ipcc_sector_id": 3, "base_value": 1500.0, "growth": 0.05},
    {"code": "FLUX_AGRICULTURE_ELEVAGE", "ipcc_sector_id": 4, "base_value": 900.0, "growth": 0.02},
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT,
                         help=f"Chemin du fichier SQLite a generer (defaut: {DEFAULT_OUTPUT})")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST,
                         help="Chemin du fichier JSON listant les anomalies injectees")
    parser.add_argument("--seed", type=int, default=42, help="Graine aleatoire (reproductibilite)")
    parser.add_argument("--years", type=int, default=7, choices=range(5, 9),
                         help="Nombre d'annees de campagnes simulees (5 a 8)")
    parser.add_argument("--start-year", type=int, default=2016, help="Premiere annee simulee")
    parser.add_argument("--min-records-per-year", type=int, default=3,
                         help="Nombre minimum de declarations activity_data par flux/annee")
    parser.add_argument("--max-records-per-year", type=int, default=4,
                         help="Nombre maximum de declarations activity_data par flux/annee")
    return parser.parse_args()


def build_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE activity_sectors (
            id INTEGER PRIMARY KEY,
            code TEXT NOT NULL
        );
        CREATE TABLE flux (
            id INTEGER PRIMARY KEY,
            code TEXT NOT NULL,
            ipcc_sector_id INTEGER NOT NULL
        );
        CREATE TABLE campaigns (
            id INTEGER PRIMARY KEY,
            year INTEGER NOT NULL
        );
        CREATE TABLE activity_data (
            id INTEGER PRIMARY KEY,
            flux_id INTEGER NOT NULL REFERENCES flux(id),
            campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
            value_l0 REAL NOT NULL,
            status TEXT NOT NULL
        );
        CREATE TABLE ventilation_lines (
            id INTEGER PRIMARY KEY,
            activity_data_id INTEGER NOT NULL REFERENCES activity_data(id),
            activity_sector_id INTEGER NOT NULL REFERENCES activity_sectors(id),
            dimension TEXT NOT NULL,
            percentage REAL NOT NULL
        );
        """
    )


def gen_sector_percentages(rng: random.Random, noise: float = 0.03) -> dict:
    raw = {sid: max(0.01, share + rng.uniform(-noise, noise)) for sid, _code, share in SECTORS}
    total = sum(raw.values())
    return {sid: (v / total) * 100.0 for sid, v in raw.items()}


def invert_sector_percentages(pct: dict) -> dict:
    """Inverse INDUSTRY <-> BUILDINGS pour simuler une repartition qui s'effondre/s'inverse."""
    inverted = dict(pct)
    inverted[1], inverted[3] = pct[3], pct[1]
    return inverted


def pick_anomalies(flux_defs: list, years: list, rng: random.Random) -> dict:
    """Choisit deliberement les combinaisons (flux, annee) qui recevront une anomalie."""
    interior_years = years[1:-1] if len(years) > 2 else years
    value_anomaly_1 = {"flux_index": 0, "year": interior_years[len(interior_years) // 2]}
    value_anomaly_2 = {"flux_index": min(2, len(flux_defs) - 1), "year": interior_years[-1]}
    distribution_anomaly = {"flux_index": min(1, len(flux_defs) - 1), "year": interior_years[0]}
    return {
        "value_deviation": [value_anomaly_1, value_anomaly_2],
        "distribution_inversion": [distribution_anomaly],
    }


def generate(args: argparse.Namespace) -> dict:
    rng = random.Random(args.seed)
    years = [args.start_year + i for i in range(args.years)]
    anomalies = pick_anomalies(FLUX_DEFINITIONS, years, rng)

    value_anomaly_keys = {(a["flux_index"], a["year"]) for a in anomalies["value_deviation"]}
    distribution_anomaly_keys = {(a["flux_index"], a["year"]) for a in anomalies["distribution_inversion"]}

    if args.output.exists():
        args.output.unlink()
    args.output.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(str(args.output))
    try:
        build_schema(conn)

        conn.executemany(
            "INSERT INTO activity_sectors (id, code) VALUES (?, ?)",
            [(sid, code) for sid, code, _share in SECTORS],
        )
        conn.executemany(
            "INSERT INTO flux (id, code, ipcc_sector_id) VALUES (?, ?, ?)",
            [(i + 1, fdef["code"], fdef["ipcc_sector_id"]) for i, fdef in enumerate(FLUX_DEFINITIONS)],
        )

        campaign_id_by_year = {}
        for i, year in enumerate(years, start=1):
            conn.execute("INSERT INTO campaigns (id, year) VALUES (?, ?)", (i, year))
            campaign_id_by_year[year] = i

        activity_data_id = 1
        ventilation_id = 1
        injected_log = []

        for flux_index, fdef in enumerate(FLUX_DEFINITIONS):
            flux_id = flux_index + 1
            for year_index, year in enumerate(years):
                trend_value = fdef["base_value"] * ((1 + fdef["growth"]) ** year_index)
                is_value_anomaly = (flux_index, year) in value_anomaly_keys
                is_distribution_anomaly = (flux_index, year) in distribution_anomaly_keys

                n_records = rng.randint(args.min_records_per_year, args.max_records_per_year)
                for _ in range(n_records):
                    noisy_value = trend_value * (1 + rng.uniform(-0.05, 0.05))
                    if is_value_anomaly:
                        noisy_value *= 1.8

                    conn.execute(
                        "INSERT INTO activity_data (id, flux_id, campaign_id, value_l0, status) "
                        "VALUES (?, ?, ?, ?, 'VALIDATED')",
                        (activity_data_id, flux_id, campaign_id_by_year[year], noisy_value),
                    )

                    pct = gen_sector_percentages(rng)
                    if is_distribution_anomaly:
                        pct = invert_sector_percentages(pct)

                    for sector_id, value in pct.items():
                        conn.execute(
                            "INSERT INTO ventilation_lines "
                            "(id, activity_data_id, activity_sector_id, dimension, percentage) "
                            "VALUES (?, ?, ?, 'SECTOR', ?)",
                            (ventilation_id, activity_data_id, sector_id, value),
                        )
                        ventilation_id += 1

                    activity_data_id += 1

                if is_value_anomaly:
                    injected_log.append(
                        {
                            "type": "VALUE_DEVIATION",
                            "flux_code": fdef["code"],
                            "year": year,
                            "description": "Valeur totale declaree en hausse de +80% par rapport a la tendance",
                        }
                    )
                if is_distribution_anomaly:
                    injected_log.append(
                        {
                            "type": "SECTOR_DISTRIBUTION_INVERSION",
                            "flux_code": fdef["code"],
                            "year": year,
                            "description": "Repartition sectorielle inversee (INDUSTRY <-> BUILDINGS)",
                        }
                    )

        conn.commit()
    finally:
        conn.close()

    manifest = {
        "generated_with_seed": args.seed,
        "years": years,
        "flux": [f["code"] for f in FLUX_DEFINITIONS],
        "injected_anomalies": injected_log,
        "note": "Jeu de donnees SYNTHETIQUE - voir README_DEMO.md",
    }
    args.manifest.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    return manifest


def print_summary(manifest: dict, output_path: Path, manifest_path: Path) -> None:
    print("=" * 72)
    print("JEU DE DONNEES DEMO SYNTHETIQUE GENERE")
    print("=" * 72)
    print(f"Fichier SQLite   : {output_path}")
    print(f"Manifest anomalies: {manifest_path}")
    print(f"Annees simulees   : {manifest['years']}")
    print(f"Flux simules      : {manifest['flux']}")
    print()
    print("Anomalies injectees deliberement (a utiliser pour la demonstration) :")
    for a in manifest["injected_anomalies"]:
        print(f"  - [{a['type']}] {a['flux_code']} / annee {a['year']} : {a['description']}")
    print()
    print("Rappel : ces donnees sont SYNTHETIQUES, generees uniquement pour la demo.")
    print("Voir ai-service/scripts/README_DEMO.md")
    print("=" * 72)


def main() -> None:
    args = parse_args()
    manifest = generate(args)
    print_summary(manifest, args.output, args.manifest)


if __name__ == "__main__":
    main()
