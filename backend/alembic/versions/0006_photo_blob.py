"""Schema v2.5, part 2: photo_blob, photo bytes in PostgreSQL (ADR-0014 amendment)

Applies `alembic/sql/0006_photo_blob.sql`: a table for re-encoded photo bytes, used when PHOTO_STORAGE
is "database" (the deployed API has no lasting disk). Additive only.

Revision ID: 0006
Revises: 0005
"""
from pathlib import Path

from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None

SQL_FILE = Path(__file__).resolve().parents[1] / "sql" / "0006_photo_blob.sql"


def upgrade() -> None:
    cursor = op.get_bind().connection.cursor()
    cursor.execute(SQL_FILE.read_text(encoding="utf-8"))
    cursor.execute("RESET search_path")  # the script sets dm, public for itself


def downgrade() -> None:
    raise NotImplementedError("schema v2.4 is forward-only; drop schema dm and migrate to 0001 instead")
