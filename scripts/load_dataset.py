"""Load a generated synthetic dataset (data/derived/<tier>) into PostgreSQL and verify it.

    cd backend
    uv run python ../scripts/load_dataset.py ../data/derived/standard --reset

For the local app (DM18, a demo that can be rebuilt after a reset), load into the development database
and give every synthetic user the throwaway demo password of seed_demo.py so they can log in:

    uv run python ../scripts/load_dataset.py ../data/derived/standard --reset --allow-non-test         --url "$DATABASE_URL" --demo-logins

By default it only touches a database whose name ends in `_test`, and `--reset` drops and rebuilds
schema `dm` from the Alembic migration first. The target URL is $TEST_DATABASE_URL or --url.

Why triggers are switched off while loading (plain language): the schema stamps every lifecycle event
with the current clock time and rejects a request whose dates are in the past, so history cannot be
replayed through the normal rules. This loader therefore turns off the schema's USER triggers for the
load (foreign keys, CHECK and exclusion constraints stay ON), computes the per-stream hash chain with
the schema's own `event_hash()` function, switches the triggers back on, and then verifies:
  * row counts equal the CSV files;
  * the hash chain of every stream passes the schema's `verify_event_chain()`;
  * the schema's `replay_state()` and the backend's own Python replay agree with the stored state;
  * the stored projections (state, version, last event time) equal the last event;
  * views work; no closing event is missing its outcomes.
Then, unless `--no-assess`, it runs the real assurance engine on every request that is waiting for
the lender or held (ASSESSED, HELD_FOR_REVIEW) and stores the assessment, as the service would have
when the request was made: the clock is the time of the request's assessment event, and outcomes
recorded after that time are left out. Historical requests keep no stored assessment.
All data is SYNTHETIC. Exit code 0 means everything loaded and verified.
"""

from __future__ import annotations

import argparse
import csv
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
sys.path.insert(0, str(BACKEND))

from alembic.config import Config  # noqa: E402
from sqlalchemy import Engine, make_url, text  # noqa: E402

from alembic import command  # noqa: E402
from app.domain.accounts.auth import hash_password  # noqa: E402
from app.domain.lifecycle.aggregate import BorrowingTransaction  # noqa: E402
from app.domain.lifecycle.transition_table import TransitionTable  # noqa: E402
from app.infra.db.session import make_engine  # noqa: E402
from app.infra.eventstore.store import load_stream  # noqa: E402

# parents before children (foreign keys are enforced during the load)
LOAD_ORDER = [
    "app_user",
    "community",
    "membership",
    "membership_decision",
    "invitation",
    "locality_verification",
    "category",
    "item",
    "borrowing_transaction",
    "lifecycle_event",
    "booking",
    "condition_report",
    "escalation_case",
    "moderator_decision",
    "outcome",
    "trust_edge",
    "review",
    "case_statement",
    "user_block",
    "notification",
]
# schema v2.4 tables: absent from a tier built before them (and from `scale`), then skipped
OPTIONAL = {"membership_decision", "invitation", "case_statement", "user_block", "notification"}
HASH_CHAIN_SQL = """
DO $$
DECLARE s uuid; e lifecycle_event; prev bytea; h bytea;
BEGIN
  FOR s IN SELECT DISTINCT stream_id FROM lifecycle_event LOOP
    prev := NULL;
    FOR e IN SELECT * FROM lifecycle_event WHERE stream_id = s ORDER BY stream_seq LOOP
      h := event_hash(prev, e);
      UPDATE lifecycle_event SET prev_hash = prev, row_hash = h WHERE event_id = e.event_id;
      prev := h;
    END LOOP;
  END LOOP;
END $$
"""


def reset_schema(engine: Engine) -> None:
    """Drop schema dm and rebuild it from the Alembic migration (same steps as the integration tests)."""
    with engine.begin() as c:
        c.execute(text("DROP SCHEMA IF EXISTS dm CASCADE"))
        c.execute(text("DROP TABLE IF EXISTS public.alembic_version"))
    cfg = Config(str(BACKEND / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND / "alembic"))
    with engine.connect() as c:  # no outer transaction: each revision commits (alembic/env.py)
        cfg.attributes["connection"] = c
        command.upgrade(cfg, "head")


DEMO_PASSWORD = "demo-password-synthetic"  # noqa: S105 - same throwaway local value as seed_demo.py


def set_demo_logins(engine: Engine) -> int:
    """Give every SYNTHETIC user the demo password (the datasets carry no password hashes).

    Only rows flagged is_synthetic are touched, and only when --demo-logins is passed."""
    with engine.begin() as c:
        return c.execute(
            text(
                "UPDATE app_user SET password_hash = :h WHERE is_synthetic AND password_hash IS NULL"
            ),
            {"h": hash_password(DEMO_PASSWORD)},
        ).rowcount


def csv_rows(path: Path) -> int:
    if not path.exists():
        return 0
    with path.open(newline="", encoding="utf-8") as f:
        return sum(1 for _ in f) - 1


def load(engine: Engine, folder: Path) -> dict[str, int]:
    """Copy every CSV in one transaction, with the schema's user triggers off."""
    counts: dict[str, int] = {}
    raw = engine.raw_connection()
    try:
        cur = raw.cursor()
        cur.execute("SET search_path = dm, public")
        cur.execute(
            "SELECT DISTINCT format('%I.%I', n.nspname, c.relname) FROM pg_trigger g "
            "JOIN pg_class c ON c.oid = g.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace "
            "WHERE NOT g.tgisinternal AND n.nspname = 'dm' ORDER BY 1"
        )
        guarded = [r[0] for r in cur.fetchall()]
        for t in guarded:
            cur.execute(f"ALTER TABLE {t} DISABLE TRIGGER USER")
        for table in LOAD_ORDER:
            path = folder / f"{table}.csv"
            if table in OPTIONAL and not path.exists():
                counts[table] = 0
                continue
            with path.open(newline="", encoding="utf-8") as f:
                reader = csv.reader(f)
                cols = next(reader)
                extra = ["prev_hash", "row_hash"] if table == "lifecycle_event" else []
                n = 0
                with cur.copy(f"COPY {table} ({', '.join(cols + extra)}) FROM STDIN") as cp:
                    for row in reader:
                        vals: list[str | None] = [None if v == "" else v for v in row]
                        if extra:  # placeholder, replaced by the real chain below
                            vals += [None, "\\x00"]
                        cp.write_row(vals)
                        n += 1
            counts[table] = n
        cur.execute(HASH_CHAIN_SQL)
        for table, col in (("lifecycle_event", "event_id"), ("category", "id")):
            cur.execute(
                f"SELECT setval(pg_get_serial_sequence('dm.{table}', '{col}'), "
                f"(SELECT max({col}) FROM {table}))"
            )
        for t in guarded:
            cur.execute(f"ALTER TABLE {t} ENABLE TRIGGER USER")
        raw.commit()
    except Exception:
        raw.rollback()
        raise
    finally:
        raw.close()
    return counts


ASSESSMENT_SQL = (
    "INSERT INTO assessment (transaction_id, generated_at, config_version, assurance_state, "
    "policy_decision, hold_reason, posterior_mean, ci90_low, ci90_high, effective_evidence, "
    "direct_evidence, indirect_evidence, manipulation_risk, manipulation_level, "
    "manipulation_corroborated, manipulation_signals, safeguards, explanation, rule_fired) "
    "VALUES (:t, :at, :cv, CAST(:st AS assurance_state), CAST(:pd AS policy_decision), "
    "CAST(:hr AS hold_reason), :pm, :lo, :hi, :ee, CAST(:de AS jsonb), CAST(:ie AS jsonb), :mr, "
    ":ml, :mc, CAST(:ms AS jsonb), CAST(:sg AS jsonb), :ex, :rf)"
)


class _AsOf:
    """The evidence as it stood at the request: outcomes recorded later are left out. (The trust graph
    is the stored one; it changes only when outcomes do, and the gap for open requests is short.)"""

    def __init__(self, source, at) -> None:  # type: ignore[no-untyped-def]
        self.source, self.at = source, at

    def borrower_outcomes(self, borrower_id):  # type: ignore[no-untyped-def]
        return [o for o in self.source.borrower_outcomes(borrower_id) if o.occurred_at <= self.at]

    def __getattr__(self, name):  # type: ignore[no-untyped-def]
        return getattr(self.source, name)


def assess_open(engine: Engine) -> int:
    """Store a real engine assessment for each request waiting for the lender or held."""
    import json

    from app.config.engine_config import load_engine_config
    from app.domain.assurance.engine import AssuranceEngine
    from app.domain.lifecycle.ports import AssessmentRequest
    from app.infra.db.evidence import PostgresEvidenceSource
    from app.infra.eventstore.postgres import PostgresLifecycleStore

    cfg = load_engine_config()
    n = 0
    with engine.begin() as c:
        rows = c.execute(
            text(
                "SELECT t.id, (SELECT max(e.occurred_at) FROM lifecycle_event e WHERE e.stream_id = t.id "
                "  AND e.event_type IN ('assessment_generated', 'held_for_review')) AS at "
                "FROM borrowing_transaction t "
                "WHERE t.current_state IN ('ASSESSED', 'HELD_FOR_REVIEW') "
                "AND NOT EXISTS (SELECT 1 FROM assessment a WHERE a.transaction_id = t.id) ORDER BY t.id"
            )
        ).all()
        store = PostgresLifecycleStore(c)
        for txn_id, at in rows:
            if at is None:
                continue
            v = store.view(txn_id)
            eng = AssuranceEngine(
                _AsOf(PostgresEvidenceSource(lambda: engine), at), cfg, clock=lambda at=at: at
            )
            r = eng.assess(
                AssessmentRequest(
                    transaction_id=v.id,
                    borrower_id=v.borrower_id,
                    lender_id=v.lender_id,
                    item_id=v.item_id,
                    value_band=v.value_band,
                    category_id=v.category_id,
                    config_version=cfg.config_version,
                    duration_days=v.duration_days,
                )
            )
            c.execute(
                text(ASSESSMENT_SQL),
                {
                    "t": txn_id,
                    "at": at,
                    "cv": r.config_version,
                    "st": r.assurance_state,
                    "pd": r.policy_decision,
                    "hr": r.hold_reason,
                    "pm": r.posterior_mean,
                    "lo": r.ci90_low,
                    "hi": r.ci90_high,
                    "ee": r.effective_evidence,
                    "de": json.dumps(r.direct_evidence),
                    "ie": json.dumps(r.indirect_evidence),
                    "mr": r.manipulation_risk,
                    "ml": r.manipulation_level,
                    "mc": r.manipulation_corroborated,
                    "ms": json.dumps(r.manipulation_signals),
                    "sg": json.dumps(r.safeguards),
                    "ex": r.explanation,
                    "rf": r.rule_fired,
                },
            )
            n += 1
    return n


def verify(engine: Engine, folder: Path, counts: dict[str, int] | None = None) -> list[str]:
    """Return a list of problems; an empty list means the loaded data is consistent."""
    problems: list[str] = []
    table = TransitionTable.load()
    with engine.connect() as c:
        for t in LOAD_ORDER:
            n = c.execute(text(f"SELECT count(*) FROM {t}")).scalar_one()
            want = csv_rows(folder / f"{t}.csv")
            if n != want:
                problems.append(f"{t}: {n} rows in the database, {want} in the CSV")
        bad_chain = c.execute(
            text(
                "SELECT count(*) FROM (SELECT DISTINCT stream_id FROM lifecycle_event) s, "
                "LATERAL verify_event_chain(s.stream_id)"
            )
        ).scalar_one()
        if bad_chain:
            problems.append(f"{bad_chain} hash-chain problems reported by verify_event_chain()")
        n = c.execute(
            text(
                "SELECT count(*) FROM borrowing_transaction "
                "WHERE replay_state(id) IS DISTINCT FROM current_state"
            )
        ).scalar_one()
        if n:
            problems.append(f"{n} transactions whose replay_state() differs from current_state")
        n = c.execute(
            text(
                "SELECT count(*) FROM borrowing_transaction t JOIN LATERAL ("
                "  SELECT * FROM lifecycle_event e WHERE e.stream_id = t.id "
                "  ORDER BY e.stream_seq DESC LIMIT 1) l ON true "
                "WHERE t.current_state <> l.new_state OR t.stream_version <> l.stream_seq "
                "   OR t.last_event_at <> l.occurred_at"
            )
        ).scalar_one()
        if n:
            problems.append(f"{n} transactions whose stored projection differs from the last event")
        for view, why in (("v_pending_outcomes", "closing events without outcomes"),):
            n = c.execute(text(f"SELECT count(*) FROM {view}")).scalar_one()
            if n:
                problems.append(f"{n} {why}")
        held = c.execute(text("SELECT count(*) FROM booking WHERE status = 'HELD'")).scalar_one()
        cal = c.execute(text("SELECT count(*) FROM v_item_calendar")).scalar_one()
        if held != cal:
            problems.append(f"v_item_calendar shows {cal} bookings, expected {held}")
        live = c.execute(
            text(
                "SELECT count(*) FROM escalation_case WHERE status IN ('OPEN','AWAITING_INFORMATION')"
            )
        ).scalar_one()
        queue = c.execute(text("SELECT count(*) FROM v_moderation_queue")).scalar_one()
        if live != queue:
            problems.append(f"v_moderation_queue shows {queue} cases, expected {live}")
        # the backend's own pure-Python replay of every stream must agree with what is stored
        for sid, state, version in c.execute(
            text("SELECT id, current_state::text, stream_version FROM borrowing_transaction")
        ).all():
            try:
                agg = BorrowingTransaction.replay(load_stream(c, sid), table)
            except Exception as exc:  # ReplayError and anything unexpected
                problems.append(f"Python replay failed for {sid}: {exc}")
                continue
            if (agg.state, agg.version) != (state, version):
                problems.append(
                    f"Python replay of {sid} gives {agg.state}/{agg.version}, stored {state}/{version}"
                )
    return problems


def main() -> int:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("folder", type=Path, help="e.g. ../data/derived/standard")
    ap.add_argument(
        "--url",
        default=os.environ.get("TEST_DATABASE_URL"),
        help="database URL (default $TEST_DATABASE_URL)",
    )
    ap.add_argument(
        "--reset", action="store_true", help="drop and rebuild schema dm first (wipes the database)"
    )
    ap.add_argument(
        "--allow-non-test",
        action="store_true",
        help="allow a database whose name does not end in _test",
    )
    ap.add_argument(
        "--verify-only", action="store_true", help="do not load; only verify what is there"
    )
    ap.add_argument(
        "--no-assess",
        action="store_true",
        help="do not run the engine on the open requests after loading",
    )
    ap.add_argument(
        "--demo-logins",
        action="store_true",
        help="after loading, set the throwaway demo password on every synthetic user (local demos)",
    )
    a = ap.parse_args()
    if not a.url:
        print("set TEST_DATABASE_URL or pass --url", file=sys.stderr)
        return 2
    name = make_url(a.url).database or ""
    if not name.endswith("_test") and not a.allow_non_test:
        print(
            f"refusing to touch database {name!r}: its name does not end in _test (use --allow-non-test)",
            file=sys.stderr,
        )
        return 2
    engine = make_engine(a.url)
    if not a.verify_only:
        if a.reset:
            reset_schema(engine)
        counts = load(engine, a.folder)
        print("loaded:", ", ".join(f"{k} {v}" for k, v in counts.items()))
        if not a.no_assess:
            print(f"assessed {assess_open(engine)} open requests with the engine")
        if a.demo_logins:
            print(
                f"demo logins set for {set_demo_logins(engine)} synthetic users (see DEMO_PASSWORD)"
            )
    problems = verify(engine, a.folder)
    for p in problems:
        print("PROBLEM:", p)
    print("verified" if not problems else f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
