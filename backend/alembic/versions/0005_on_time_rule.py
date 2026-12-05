"""Schema v2.5: one "on time" rule, measured at return_initiated (review A1, ADR-0017)

Applies `alembic/sql/0005_on_time_rule.sql`: replaces event_validate() so the closing check compares
the borrower's return_initiated with due_at (extensions included). Stored events are not re-checked.

Revision ID: 0005
Revises: 0004
"""
from pathlib import Path

from alembic import op

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None

SQL_FILE = Path(__file__).resolve().parents[1] / "sql" / "0005_on_time_rule.sql"


def upgrade() -> None:
    cursor = op.get_bind().connection.cursor()
    cursor.execute(SQL_FILE.read_text(encoding="utf-8"))
    cursor.execute("RESET search_path")  # the script sets dm, public for itself


def downgrade() -> None:
    raise NotImplementedError("schema v2.4 is forward-only; drop schema dm and migrate to 0001 instead")
