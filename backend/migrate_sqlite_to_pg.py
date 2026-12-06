"""Migrate data from local SQLite (data/innova.db) to an online PostgreSQL DATABASE_URL."""
import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
load_dotenv(BASE_DIR / ".env")

import app.models  # noqa: E402, F401 - register all models on Base.metadata
from app.core.database import Base  # noqa: E402


def migrate() -> None:
    """Copy all rows from local SQLite to target PostgreSQL and reset sequences."""
    target_url = os.getenv("DATABASE_URL", "").strip()
    if not target_url or target_url.startswith("sqlite"):
        print("ERROR: Set a PostgreSQL DATABASE_URL in backend/.env before running migration.")
        sys.exit(1)

    if target_url.startswith("postgres://"):
        target_url = "postgresql+psycopg2://" + target_url[len("postgres://"):]
    elif target_url.startswith("postgresql://"):
        target_url = "postgresql+psycopg2://" + target_url[len("postgresql://"):]

    sqlite_path = BASE_DIR / "data" / "innova.db"
    if not sqlite_path.exists():
        print(f"ERROR: Local SQLite database not found at {sqlite_path}")
        sys.exit(1)

    src_engine = create_engine(f"sqlite:///{sqlite_path.as_posix()}")
    dst_engine = create_engine(target_url, pool_pre_ping=True)

    print("Creating tables on target PostgreSQL database...")
    Base.metadata.create_all(bind=dst_engine)

    with src_engine.connect() as src_conn, dst_engine.begin() as dst_conn:
        for table in Base.metadata.sorted_tables:
            rows = src_conn.execute(table.select()).mappings().all()
            if not rows:
                print(f"  - {table.name}: 0 rows (skipped)")
                continue

            existing_count = dst_conn.execute(
                text(f'SELECT COUNT(*) FROM "{table.name}"')
            ).scalar_one()
            if existing_count > 0:
                print(f"  - {table.name}: target already has {existing_count} rows (skipped)")
                continue

            dst_conn.execute(table.insert(), [dict(r) for r in rows])
            print(f"  - {table.name}: migrated {len(rows)} rows")

            if "id" in table.c:
                dst_conn.execute(
                    text(
                        f"SELECT setval(pg_get_serial_sequence('\"{table.name}\"', 'id'), "
                        f"COALESCE((SELECT MAX(id) FROM \"{table.name}\"), 1), true)"
                    )
                )

    print("Migration completed successfully.")


if __name__ == "__main__":
    migrate()

