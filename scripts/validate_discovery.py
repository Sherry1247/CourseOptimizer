"""Check data/discovery.json before it ships.

Errors (exit 1): structural problems, missing sources or dates, courses not in the catalog.
Warnings: labs or join pages not re-checked within --max-age-days (exit 1 with --strict).

    python scripts/validate_discovery.py
    python scripts/validate_discovery.py --strict --max-age-days 60
"""

from __future__ import annotations

import argparse
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import catalog_db  # noqa: E402
from discovery import DEFAULT_PATH, MAX_AGE_DAYS, DiscoveryIndex  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--path", type=Path, default=DEFAULT_PATH)
    parser.add_argument("--db", type=Path, default=ROOT / "data" / "badgerplan.db",
                        help="catalog database used to check course codes (run scripts/init_db.py first)")
    parser.add_argument("--max-age-days", type=int, default=MAX_AGE_DAYS)
    parser.add_argument("--strict", action="store_true", help="treat stale entries as errors")
    args = parser.parse_args()

    try:
        index = DiscoveryIndex(args.path)
    except ValueError as error:
        print(f"ERROR {error}")
        return 1
    print(f"{len(index.labs)} labs, {len(index.orgs)} organizations, {len(index.routes)} routes, {len(index.faculty)} faculty cards: structure OK")

    failed = False
    if args.db.exists():
        connection = catalog_db.connect(args.db)
        unknown = index.unknown_course_codes(catalog_db.load_courses(connection))
        for lab_id, code in unknown:
            print(f"ERROR {lab_id}: related course {code} is not in the catalog")
        failed = bool(unknown)
    else:
        print(f"note: {args.db} not found, course codes were not checked")

    stale = index.stale_entries(max_age_days=args.max_age_days)
    for row in stale:
        print(f"WARN  {row['name']} ({row['kind']}) last checked {row['last_verified_at']}, {row['age_days']} days ago")
    if not stale:
        print(f"every entry was checked within {args.max_age_days} days")
    return 1 if failed or (stale and args.strict) else 0


if __name__ == "__main__":
    raise SystemExit(main())
