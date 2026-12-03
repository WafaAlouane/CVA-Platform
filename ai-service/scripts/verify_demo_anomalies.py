#!/usr/bin/env python3
"""Verifie manuellement, sur le jeu de donnees demo SQLite, que le modele de
coherence (router.py / model_service.py) detecte bien les anomalies injectees
par generate_demo_dataset.py.

Ce script :
  1. redirige data_loader vers le SQLite demo (meme mecanisme que
     `model_trainer.py --train-on-demo`, via la variable d'environnement
     AI_SERVICE_DEMO_SQLITE_PATH) ;
  2. lit demo_dataset_anomalies.json pour retrouver les activity_data_id
     concernes par chaque anomalie injectee, et quelques activity_data_id
     "normaux" pour verifier l'absence de faux positifs ;
  3. appelle directement `coherence.router.check_coherence` (le meme code
     que l'endpoint POST /coherence/check) pour chaque id, et affiche le
     resultat brut ;
  4. imprime un rapport pass/fail par anomalie.

Usage:
    python ai-service/scripts/verify_demo_anomalies.py
    python ai-service/scripts/verify_demo_anomalies.py --db-path scripts/demo_dataset.sqlite \
        --manifest scripts/demo_dataset_anomalies.json
"""
import argparse
import json
import os
import random
import sqlite3
from pathlib import Path

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "demo_dataset.sqlite"
DEFAULT_MANIFEST = Path(__file__).resolve().parent / "demo_dataset_anomalies.json"

EXPECTED_ANGLE = {
    "VALUE_DEVIATION": "temporal_anomaly",
    "SECTOR_DISTRIBUTION_INVERSION": "distribution_anomaly",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db-path", type=Path, default=DEFAULT_DB_PATH)
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--n-normal-samples", type=int, default=4,
                         help="Nombre d'activity_data NON anormales a verifier en controle negatif")
    parser.add_argument("--seed", type=int, default=1)
    return parser.parse_args()


def activity_data_ids_for(conn: sqlite3.Connection, flux_code: str, year: int) -> list[int]:
    row = conn.execute("SELECT id FROM flux WHERE code = ?", (flux_code,)).fetchone()
    if row is None:
        raise ValueError(f"Flux inconnu dans le dataset: {flux_code}")
    flux_id = row[0]

    row = conn.execute("SELECT id FROM campaigns WHERE year = ?", (year,)).fetchone()
    if row is None:
        raise ValueError(f"Annee inconnue dans le dataset: {year}")
    campaign_id = row[0]

    rows = conn.execute(
        "SELECT id FROM activity_data WHERE flux_id = ? AND campaign_id = ? AND status = 'VALIDATED'",
        (flux_id, campaign_id),
    ).fetchall()
    return [r[0] for r in rows]


def pick_normal_activity_data_ids(
    conn: sqlite3.Connection, anomalous_pairs: set[tuple[str, int]], n: int, rng: random.Random
) -> list[int]:
    rows = conn.execute(
        """
        SELECT ad.id, f.code, c.year
        FROM activity_data ad
        JOIN flux f ON ad.flux_id = f.id
        JOIN campaigns c ON ad.campaign_id = c.id
        WHERE ad.status = 'VALIDATED'
        """
    ).fetchall()
    candidates = [r[0] for r in rows if (r[1], r[2]) not in anomalous_pairs]
    rng.shuffle(candidates)
    return candidates[:n]


def main() -> None:
    args = parse_args()

    if not args.db_path.exists():
        raise SystemExit(f"Dataset demo introuvable: {args.db_path}")
    if not args.manifest.exists():
        raise SystemExit(f"Manifest introuvable: {args.manifest}")

    # Doit etre fait AVANT d'importer coherence.* (get_engine() est lru_cache).
    os.environ["AI_SERVICE_DEMO_SQLITE_PATH"] = str(args.db_path)

    from coherence.router import check_coherence
    from coherence.schemas import CoherenceCheckRequest

    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    injected = manifest["injected_anomalies"]
    anomalous_pairs = {(a["flux_code"], a["year"]) for a in injected}

    conn = sqlite3.connect(str(args.db_path))
    rng = random.Random(args.seed)

    print("=" * 80)
    print("VERIFICATION MANUELLE DES ANOMALIES INJECTEES (jeu de donnees SYNTHETIQUE)")
    print("=" * 80)

    results = []
    for anomaly in injected:
        flux_code = anomaly["flux_code"]
        year = anomaly["year"]
        expected_angle = EXPECTED_ANGLE[anomaly["type"]]
        ids = activity_data_ids_for(conn, flux_code, year)

        print(f"\n--- Anomalie injectee : [{anomaly['type']}] {flux_code} / annee {year} ---")
        print(f"    activity_data_id concernes : {ids}")

        detected_any = False
        raw_for_report = []
        for aid in ids:
            response = check_coherence(CoherenceCheckRequest(activity_data_id=aid))
            payload = response.model_dump()
            print(f"    id={aid} -> {json.dumps(payload, indent=2, ensure_ascii=False)}")

            angle_result = payload[expected_angle]
            if angle_result["is_anomaly"]:
                detected_any = True
            raw_for_report.append((aid, angle_result))

        results.append(
            {
                "type": anomaly["type"],
                "flux_code": flux_code,
                "year": year,
                "expected_angle": expected_angle,
                "detected": detected_any,
                "raw": raw_for_report,
            }
        )

    print("\n" + "=" * 80)
    print("CONTROLE NEGATIF - activity_data NON anormales (attendu : is_anomaly=false)")
    print("=" * 80)

    normal_ids = pick_normal_activity_data_ids(conn, anomalous_pairs, args.n_normal_samples, rng)
    normal_results = []
    for aid in normal_ids:
        response = check_coherence(CoherenceCheckRequest(activity_data_id=aid))
        payload = response.model_dump()
        print(f"\nid={aid} -> {json.dumps(payload, indent=2, ensure_ascii=False)}")
        false_positive = payload["temporal_anomaly"]["is_anomaly"] or payload["distribution_anomaly"]["is_anomaly"]
        normal_results.append({"activity_data_id": aid, "false_positive": false_positive, "raw": payload})

    conn.close()

    print("\n" + "=" * 80)
    print("RAPPORT FINAL")
    print("=" * 80)
    for r in results:
        status = "DETECTEE" if r["detected"] else "NON DETECTEE"
        print(f"[{r['type']}] {r['flux_code']} / {r['year']} ({r['expected_angle']}) : {status}")
        if not r["detected"]:
            print("  -> scores bruts obtenus (pour ajustement eventuel du seuil, ne pas modifier le modele) :")
            for aid, angle_result in r["raw"]:
                print(f"     id={aid} : {angle_result}")

    n_false_positives = sum(1 for r in normal_results if r["false_positive"])
    print(f"\nControle negatif : {n_false_positives}/{len(normal_results)} faux positifs sur les activity_data normales.")
    print("=" * 80)


if __name__ == "__main__":
    main()
