"""Enrichissement de la base de dev avec des historiques VALIDATED réalistes,
couvrant les scenarios de controle de coherence (temporel + repartition).

Ajout uniquement : ne modifie ni ne supprime aucune ligne existante
(campaigns, activity_data, ventilation_lines). Reutilise des flux et
secteurs deja presents en base.

Usage:
    python scripts/seed_demo_scenarios.py
"""
import json
from datetime import date, datetime
from pathlib import Path

import psycopg2
from psycopg2.extras import RealDictCursor

DB_DSN = dict(host="127.0.0.1", port=5433, dbname="cva_platform", user="postgres", password="admin")

CREATED_BY_ID = 10   # acteur.steg@cva.tn (ACTOR_A) - saisie
VALIDATED_BY_ID = 7  # pfn@cva.tn (PFN) - validation

ACTIVITY_SECTORS = {"INDUSTRY": 1, "TRANSPORT": 2, "BUILDINGS": 3, "AGRICULTURE": 4, "WASTE": 5, "SERVICES": 12}
TERRITORIES = {
    "TUNIS": 726, "ARIANA": 727, "BEN_AROUS": 728, "NABEUL": 730,
    "BIZERTE": 732, "KAIROUAN": 737, "SOUSSE": 740, "MONASTIR": 741,
    "SFAX": 743, "GABES": 747,
}
TECHNOLOGIES = {"TEC-VP": 32, "TEC-PL": 33, "TEC-BUS": 34}

MANIFEST_PATH = Path(__file__).resolve().parent / "seed_demo_scenarios_manifest.json"


def get_or_create_campaign(cur, year: int) -> int:
    cur.execute("SELECT id, status FROM campaigns WHERE year = %s", (year,))
    row = cur.fetchone()
    if row:
        if row["status"] != "VALIDATED":
            raise RuntimeError(
                f"La campagne {year} existe deja avec le statut {row['status']} - "
                "on ne touche pas aux campagnes existantes non VALIDATED."
            )
        return row["id"]

    created_at = datetime(year + 1, 2, 1, 9, 0, 0)
    cur.execute(
        """
        INSERT INTO campaigns (year, name, status, description, created_by_id, created_at, updated_at)
        VALUES (%s, %s, 'VALIDATED', %s, %s, %s, %s)
        RETURNING id
        """,
        (year, f"Campagne {year}", f"Inventaire GES annee {year} - Valide", 1, created_at, created_at),
    )
    return cur.fetchone()["id"]


def insert_activity_data(cur, campaign_id: int, flux_id: int, value_l0: float, unit: str,
                          comment: str, year: int) -> int:
    created_at = datetime(year + 1, 2, 10, 10, 0, 0)
    validated_at = datetime(year + 1, 3, 15, 14, 30, 0)
    cur.execute(
        """
        INSERT INTO activity_data
            (campaign_id, flux_id, value_l0, unit, status, comment,
             created_by_id, validated_by_id, validated_at, created_at, updated_at)
        VALUES (%s, %s, %s, %s, 'VALIDATED', %s, %s, %s, %s, %s, %s)
        RETURNING id
        """,
        (campaign_id, flux_id, value_l0, unit, comment,
         CREATED_BY_ID, VALIDATED_BY_ID, validated_at, created_at, created_at),
    )
    return cur.fetchone()["id"]


def insert_territory_lines(cur, activity_data_id: int, value_l0: float, splits: dict):
    for territory_code, pct in splits.items():
        cur.execute(
            """
            INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, territory_id)
            VALUES (%s, 'TERRITORY', %s, %s, %s)
            """,
            (activity_data_id, round(value_l0 * pct / 100, 2), pct, TERRITORIES[territory_code]),
        )


def insert_sector_lines(cur, activity_data_id: int, value_l0: float, splits: dict):
    for sector_code, pct in splits.items():
        cur.execute(
            """
            INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, activity_sector_id)
            VALUES (%s, 'SECTOR', %s, %s, %s)
            """,
            (activity_data_id, round(value_l0 * pct / 100, 2), pct, ACTIVITY_SECTORS[sector_code]),
        )


def insert_technology_lines(cur, activity_data_id: int, value_l0: float, splits: dict):
    for tech_code, pct in splits.items():
        cur.execute(
            """
            INSERT INTO ventilation_lines (activity_data_id, dimension, value, percentage, technology_id)
            VALUES (%s, 'TECHNOLOGY', %s, %s, %s)
            """,
            (activity_data_id, round(value_l0 * pct / 100, 2), pct, TECHNOLOGIES[tech_code]),
        )


def main():
    manifest = []

    conn = psycopg2.connect(cursor_factory=RealDictCursor, **DB_DSN)
    try:
        with conn:
            with conn.cursor() as cur:

                # ---- Scenario 1 : COHERENT - FLUX-GAZ (id=2), tendance + bruit naturel ----
                flux_id = 2
                unit = "TJ"
                territory_split = {"TUNIS": 30, "SFAX": 20, "SOUSSE": 15, "BIZERTE": 20, "GABES": 15}
                sector_split = {"INDUSTRY": 55, "BUILDINGS": 30, "SERVICES": 15}
                series = {
                    2016: 92000, 2017: 95200, 2018: 98800, 2019: 101500,
                    2020: 96800, 2021: 102300, 2022: 108000,
                }
                for year, value in series.items():
                    campaign_id = get_or_create_campaign(cur, year)
                    comment = f"Consommation nationale de gaz naturel {year} - Source: STEG"
                    ad_id = insert_activity_data(cur, campaign_id, flux_id, value, unit, comment, year)
                    insert_territory_lines(cur, ad_id, value, territory_split)
                    insert_sector_lines(cur, ad_id, value, sector_split)
                    manifest.append({
                        "activity_data_id": ad_id, "campaign_id": campaign_id, "flux_id": flux_id,
                        "scenario": "coherent", "date_insertion": date.today().isoformat(),
                    })

                # ---- Scenario 2 : ANOMALIE TEMPORELLE - FLUX-FUEL (id=3), pic +~75% une annee ----
                flux_id = 3
                unit = "tonnes"
                territory_split = {"SFAX": 35, "GABES": 25, "BIZERTE": 20, "TUNIS": 20}
                sector_split = {"INDUSTRY": 70, "TRANSPORT": 20, "SERVICES": 10}
                series = {
                    2016: 18000, 2017: 18650, 2018: 19300, 2019: 20050,
                    2020: 36300,  # anomalie : ~+75% par rapport a la tendance (~20750)
                    2021: 21400, 2022: 22100,
                }
                for year, value in series.items():
                    campaign_id = get_or_create_campaign(cur, year)
                    comment = f"Consommation nationale de fuel {year} - Source: STIR/ONE"
                    ad_id = insert_activity_data(cur, campaign_id, flux_id, value, unit, comment, year)
                    insert_territory_lines(cur, ad_id, value, territory_split)
                    insert_sector_lines(cur, ad_id, value, sector_split)
                    manifest.append({
                        "activity_data_id": ad_id, "campaign_id": campaign_id, "flux_id": flux_id,
                        "scenario": "anomalie_temporelle", "date_insertion": date.today().isoformat(),
                    })

                # ---- Scenario 3 : ANOMALIE DE REPARTITION - FLUX-ESS (id=23) ----
                flux_id = 23
                unit = "tonnes"
                territory_split = {"TUNIS": 25, "SFAX": 20, "SOUSSE": 15, "NABEUL": 15, "BIZERTE": 25}
                technology_split = {"TEC-VP": 60, "TEC-PL": 25, "TEC-BUS": 15}
                normal_sector_split = {"TRANSPORT": 92, "SERVICES": 8}
                anomalous_sector_split = {"TRANSPORT": 55, "SERVICES": 45}
                series = {
                    2016: 780000, 2017: 810000, 2018: 843000,
                    2019: 880000,  # anomalie de repartition (total dans la tendance)
                    2020: 830000, 2021: 866000, 2022: 902000,
                }
                for year, value in series.items():
                    campaign_id = get_or_create_campaign(cur, year)
                    comment = f"Consommation nationale d'essence {year} - Source: Direction Generale de l'Energie"
                    ad_id = insert_activity_data(cur, campaign_id, flux_id, value, unit, comment, year)
                    insert_territory_lines(cur, ad_id, value, territory_split)
                    insert_technology_lines(cur, ad_id, value, technology_split)
                    sector_split = anomalous_sector_split if year == 2019 else normal_sector_split
                    insert_sector_lines(cur, ad_id, value, sector_split)
                    manifest.append({
                        "activity_data_id": ad_id, "campaign_id": campaign_id, "flux_id": flux_id,
                        "scenario": "anomalie_repartition", "date_insertion": date.today().isoformat(),
                    })

                # ---- Scenario 4 : CONFIANCE FAIBLE - FLUX-CIM (id=25), seulement 2 annees ----
                flux_id = 25
                unit = "tonnes"
                territory_split = {"BIZERTE": 35, "GABES": 30, "KAIROUAN": 35}
                series = {2021: 950000, 2022: 990000}
                for year, value in series.items():
                    campaign_id = get_or_create_campaign(cur, year)
                    comment = f"Production nationale de ciment {year} - Source: cimenteries locales"
                    ad_id = insert_activity_data(cur, campaign_id, flux_id, value, unit, comment, year)
                    insert_territory_lines(cur, ad_id, value, territory_split)
                    manifest.append({
                        "activity_data_id": ad_id, "campaign_id": campaign_id, "flux_id": flux_id,
                        "scenario": "confidence_faible", "date_insertion": date.today().isoformat(),
                    })

        MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"OK - {len(manifest)} lignes ActivityData inserees.")
        print(f"Manifeste ecrit dans {MANIFEST_PATH}")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
