#!/usr/bin/env python3
"""Ajoute UN cas d'anomalie supplementaire (temporel + repartition) au jeu de
donnees demo SQLite deja genere par generate_demo_dataset.py, sans toucher aux
donnees/anomalies existantes.

ATTENTION - PORTEE DE CE SCRIPT :
  - Reutilise les constantes/fonctions de generate_demo_dataset.py (SECTORS,
    FLUX_DEFINITIONS, gen_sector_percentages) - meme logique, pas de
    duplication de regles metier.
  - N'ouvre et n'ecrit QUE le fichier SQLite local passe via --db-path.
  - Ne se connecte JAMAIS a Postgres. Aucune variable d'environnement de
    connexion DB n'est lue ni ecrite par ce script.
  - N'INSERT que de nouvelles lignes (nouvelle campagne/annee, nouveaux
    activity_data, nouvelles ventilation_lines). Aucun UPDATE ni DELETE sur
    les tables existantes.

Le cas ajoute, sur un meme flux/annee (FLUX_BATIMENT_RESIDENTIEL) :
  - VALUE_DEVIATION      : value_l0 a +100% par rapport a la tendance
    historique du flux (angle 1 - temporal_anomaly).
  - SECTOR_DISTRIBUTION_INVERSION : le secteur BUILDINGS, qui pese ~15% en
    moyenne dans l'historique, bondit a ~70% une annee (angle 2 -
    distribution_anomaly). Le type reutilise volontairement le meme libelle
    que celui deja connu de verify_demo_anomalies.py (EXPECTED_ANGLE).

Usage:
    python ai-service/scripts/add_demo_anomaly.py
    python ai-service/scripts/add_demo_anomaly.py --db-path scripts/demo_dataset.sqlite \
        --manifest scripts/demo_dataset_anomalies.json
"""
import argparse
import json
import random
import sqlite3
from pathlib import Path

from generate_demo_dataset import FLUX_DEFINITIONS, SECTORS, gen_sector_percentages

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "demo_dataset.sqlite"
DEFAULT_MANIFEST = Path(__file__).resolve().parent / "demo_dataset_anomalies.json"

TARGET_FLUX_CODE = "FLUX_BATIMENT_RESIDENTIEL"
VALUE_DEVIATION_MULTIPLIER = 2.0  # +100% par rapport a la tendance
SPIKE_SECTOR_CODE = "BUILDINGS"
SPIKE_SECTOR_SHARE = 0.70  # bondit de ~15% (historique) a 70%


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db-path", type=Path, default=DEFAULT_DB_PATH)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--seed", type=int, default=99)
    parser.add_argument("--n-records", type=int, default=3,
                         help="Nombre de declarations activity_data pour l'annee ajoutee")
    return parser.parse_args()


def spiked_sector_percentages(rng: random.Random) -> dict:
    """Repartition normale, sauf le secteur cible qui bondit a SPIKE_SECTOR_SHARE."""
    pct = gen_sector_percentages(rng)
    spike_id = next(sid for sid, code, _share in SECTORS if code == SPIKE_SECTOR_CODE)
    other_ids = [sid for sid, _code, _share in SECTORS if sid != spike_id]

    remaining_pct = 100.0 - SPIKE_SECTOR_SHARE * 100.0
    other_total = sum(pct[sid] for sid in other_ids) or 1.0

    result = {spike_id: SPIKE_SECTOR_SHARE * 100.0}
    for sid in other_ids:
        result[sid] = pct[sid] / other_total * remaining_pct
    return result


def main() -> None:
    args = parse_args()

    if not args.db_path.exists():
        raise SystemExit(
            f"Dataset demo introuvable: {args.db_path}\n"
            "Generez-le d'abord avec: python ai-service/scripts/generate_demo_dataset.py"
        )
    if not args.manifest.exists():
        raise SystemExit(f"Manifest introuvable: {args.manifest}")

    fdef = next((f for f in FLUX_DEFINITIONS if f["code"] == TARGET_FLUX_CODE), None)
    if fdef is None:
        raise SystemExit(f"Flux inconnu dans generate_demo_dataset.FLUX_DEFINITIONS: {TARGET_FLUX_CODE}")

    rng = random.Random(args.seed)
    conn = sqlite3.connect(str(args.db_path))
    created_ids: list[int] = []
    try:
        flux_row = conn.execute(
            "SELECT id FROM flux WHERE code = ?", (TARGET_FLUX_CODE,)
        ).fetchone()
        if flux_row is None:
            raise SystemExit(f"Flux absent du SQLite demo: {TARGET_FLUX_CODE}")
        flux_id = flux_row[0]

        last_year = conn.execute("SELECT MAX(year) FROM campaigns").fetchone()[0]
        new_year = last_year + 1

        existing_campaign = conn.execute(
            "SELECT id FROM campaigns WHERE year = ?", (new_year,)
        ).fetchone()
        if existing_campaign is not None:
            campaign_id = existing_campaign[0]
        else:
            max_campaign_id = conn.execute("SELECT MAX(id) FROM campaigns").fetchone()[0]
            campaign_id = max_campaign_id + 1
            conn.execute("INSERT INTO campaigns (id, year) VALUES (?, ?)", (campaign_id, new_year))

        last_year_values = [
            row[0]
            for row in conn.execute(
                "SELECT ad.value_l0 FROM activity_data ad JOIN campaigns c ON ad.campaign_id = c.id "
                "WHERE ad.flux_id = ? AND c.year = ?",
                (flux_id, last_year),
            ).fetchall()
        ]
        if not last_year_values:
            raise SystemExit(f"Aucune donnee existante pour {TARGET_FLUX_CODE} en {last_year} - dataset incoherent")
        last_year_avg = sum(last_year_values) / len(last_year_values)
        trend_value = last_year_avg * (1 + fdef["growth"])
        anomalous_value = trend_value * VALUE_DEVIATION_MULTIPLIER

        activity_data_id = (conn.execute("SELECT MAX(id) FROM activity_data").fetchone()[0] or 0) + 1
        ventilation_id = (conn.execute("SELECT MAX(id) FROM ventilation_lines").fetchone()[0] or 0) + 1

        for _ in range(args.n_records):
            noisy_value = anomalous_value * (1 + rng.uniform(-0.03, 0.03))
            conn.execute(
                "INSERT INTO activity_data (id, flux_id, campaign_id, value_l0, status) "
                "VALUES (?, ?, ?, ?, 'VALIDATED')",
                (activity_data_id, flux_id, campaign_id, noisy_value),
            )
            created_ids.append(activity_data_id)

            pct = spiked_sector_percentages(rng)
            for sector_id, value_pct in pct.items():
                conn.execute(
                    "INSERT INTO ventilation_lines "
                    "(id, activity_data_id, activity_sector_id, dimension, percentage) "
                    "VALUES (?, ?, ?, 'SECTOR', ?)",
                    (ventilation_id, activity_data_id, sector_id, value_pct),
                )
                ventilation_id += 1

            activity_data_id += 1

        conn.commit()
    finally:
        conn.close()

    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    manifest["injected_anomalies"].append(
        {
            "type": "VALUE_DEVIATION",
            "flux_code": TARGET_FLUX_CODE,
            "year": new_year,
            "description": (
                "Valeur totale declaree en hausse de +100% par rapport a la tendance "
                "(ajoutee via add_demo_anomaly.py)"
            ),
        }
    )
    manifest["injected_anomalies"].append(
        {
            "type": "SECTOR_DISTRIBUTION_INVERSION",
            "flux_code": TARGET_FLUX_CODE,
            "year": new_year,
            "description": (
                f"Part du secteur {SPIKE_SECTOR_CODE} passant de ~15% (historique) a "
                f"~{int(SPIKE_SECTOR_SHARE * 100)}% declaree (ajoutee via add_demo_anomaly.py)"
            ),
        }
    )
    if new_year not in manifest["years"]:
        manifest["years"] = sorted(set(manifest["years"]) | {new_year})
    args.manifest.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")

    print("=" * 72)
    print("ANOMALIE SUPPLEMENTAIRE AJOUTEE AU JEU DE DONNEES DEMO")
    print("=" * 72)
    print(f"Flux                 : {TARGET_FLUX_CODE} (id={flux_id})")
    print(f"Annee ajoutee        : {new_year} (campaign_id={campaign_id})")
    print(f"Tendance estimee     : {trend_value:.2f}")
    print(f"Valeur anomale       : ~{anomalous_value:.2f} (x{VALUE_DEVIATION_MULTIPLIER})")
    print(f"Secteur en pic       : {SPIKE_SECTOR_CODE} -> ~{int(SPIKE_SECTOR_SHARE * 100)}%")
    print(f"activity_data_id crees : {created_ids}")
    print(f"Manifest mis a jour  : {args.manifest}")
    print("=" * 72)


if __name__ == "__main__":
    main()
