"""PostgreSQL evidence for the assurance engine (EvidenceSource in domain/assurance/engine).

Each read uses its own short connection: the engine runs in a worker thread with a timeout, apart
from the command's own transaction, and reads only committed history. Each query is limited to the
time the assessment has left, so a slow query cannot keep the worker busy after a timeout (A13).
"""

from collections.abc import Callable, Iterator
from contextlib import contextmanager
from datetime import datetime
from uuid import UUID

from sqlalchemy import Connection, Engine, text

from app.domain.assurance.detection.manipulation import Complaint, ReviewSnapshot
from app.domain.assurance.engine import OutcomeSnapshot
from app.domain.lifecycle.ports import remaining_ms
from app.infra.db.trust_graph import load_graph


class PostgresEvidenceSource:
    def __init__(self, db: Callable[[], Engine]) -> None:
        self.db = db

    @contextmanager
    def _connect(self) -> Iterator[Connection]:
        """A short connection whose queries stop when the assessment's time is up (A13)."""
        with self.db().connect() as c:
            ms = remaining_ms()
            if ms is not None:  # local to this connection's transaction, so the pool stays clean
                c.execute(
                    text("SELECT set_config('statement_timeout', :ms, true)"), {"ms": str(ms)}
                )
            yield c

    def borrower_outcomes(self, borrower_id: UUID) -> list[OutcomeSnapshot]:
        with self._connect() as c:
            rows = c.execute(
                text(
                    "SELECT occurred_at, success, status::text, category_id, value_band::text, "
                    "EXTRACT(EPOCH FROM loan_duration) / 86400.0, observer_id::text "
                    "FROM outcome WHERE subject_id = :b "
                    "AND subject_role = 'BORROWER' AND metric = 'ON_TIME_RETURN'"
                ),
                {"b": borrower_id},
            ).all()
        return [OutcomeSnapshot(r[0], r[1], r[2], r[3], r[4], float(r[5]), r[6]) for r in rows]

    def trust_graph(self) -> dict[str, dict[str, float]]:
        with self._connect() as c:
            return load_graph(c, "BORROWER", "ON_TIME_RETURN")

    def open_dispute(self, borrower_id: UUID) -> bool:
        """A live dispute on any loan where the borrower is a party, in either role."""
        with self._connect() as c:
            return bool(
                c.execute(
                    text(
                        "SELECT EXISTS (SELECT 1 FROM escalation_case ec JOIN borrowing_transaction t "
                        "ON t.id = ec.transaction_id WHERE ec.trigger_type = 'DISPUTE' "
                        "AND ec.status IN ('OPEN', 'AWAITING_INFORMATION') "
                        "AND :b IN (t.borrower_id, t.lender_id))"
                    ),
                    {"b": borrower_id},
                ).scalar_one()
            )

    def resolved_disputes_since(self, borrower_id: UUID, since: datetime) -> int:
        """Disputes raised against the borrower on their loans and closed by a moderator since
        `since`. A dispute the borrower raised (a complaint, as in ES-05) is not held against them."""
        with self._connect() as c:
            return int(
                c.execute(
                    text(
                        "SELECT count(*) FROM escalation_case ec JOIN borrowing_transaction t "
                        "ON t.id = ec.transaction_id WHERE ec.trigger_type = 'DISPUTE' "
                        "AND ec.status IN ('DECIDED', 'REVERSED') AND ec.closed_at >= :since "
                        "AND t.borrower_id = :b AND ec.raised_by <> :b"
                    ),
                    {"b": borrower_id, "since": since},
                ).scalar_one()
            )

    def verification_ok(self, borrower_id: UUID, item_id: UUID) -> bool:
        with self._connect() as c:
            return bool(
                c.execute(
                    text(
                        "SELECT u.verification_level >= i.required_verification FROM app_user u, item i "
                        "WHERE u.id = :b AND i.id = :i"
                    ),
                    {"b": borrower_id, "i": item_id},
                ).scalar_one_or_none()
            )

    def display_names(self, user_ids: list[str]) -> dict[str, str]:
        if not user_ids:
            return {}
        with self._connect() as c:
            rows = c.execute(
                text("SELECT id::text, display_name FROM app_user WHERE id::text = ANY(:ids)"),
                {"ids": user_ids},
            ).all()
        return {r[0]: r[1] for r in rows}

    def reviews_since(self, since: datetime) -> list[ReviewSnapshot]:
        """Every review since `since`, with its lowest rating and whether the reviewed loan's return
        was confirmed (COMPLETED, and neither return report disagrees)."""
        with self._connect() as c:
            rows = c.execute(
                text(
                    "SELECT r.id::text, r.reviewer_id::text, r.reviewee_id::text, "
                    "(SELECT min(v::int) FROM jsonb_each_text(r.ratings) AS e(k, v)), r.comment, "
                    "r.created_at, t.current_state = 'COMPLETED' AND NOT EXISTS (SELECT 1 FROM "
                    "condition_report cr WHERE cr.transaction_id = t.id AND cr.phase = 'RETURN' "
                    "AND NOT cr.condition_agreed) FROM review r JOIN borrowing_transaction t "
                    "ON t.id = r.transaction_id WHERE r.created_at >= :since"
                ),
                {"since": since},
            ).all()
        return [ReviewSnapshot(r[0], r[1], r[2], r[3], r[4], r[5], bool(r[6])) for r in rows]

    def account_context(
        self, user_id: UUID, since: datetime
    ) -> tuple[datetime | None, frozenset[str] | None]:
        """Account creation time (S3) and the invitation-tree links of S5 (DA-15 section 4):
        accounts invited by the same inviter as the user, or invited by the user, whose invitation
        was used since `since`. None for the links when the user never joined through an invitation.
        """
        with self._connect() as c:
            created = c.execute(
                text("SELECT created_at FROM app_user WHERE id = :u"), {"u": user_id}
            ).scalar_one_or_none()
            inviters = (
                c.execute(
                    text(
                        "SELECT DISTINCT i.inviter_id FROM locality_verification lv "
                        "JOIN membership m ON m.id = lv.membership_id "
                        "JOIN invitation i ON i.id = lv.invitation_id WHERE m.user_id = :u"
                    ),
                    {"u": user_id},
                )
                .scalars()
                .all()
            )
            if not inviters:
                return created, None
            linked = (
                c.execute(
                    text(
                        "SELECT DISTINCT m.user_id::text FROM locality_verification lv "
                        "JOIN membership m ON m.id = lv.membership_id "
                        "JOIN invitation i ON i.id = lv.invitation_id "
                        "WHERE m.user_id <> :u AND lv.checked_at >= :since "
                        "AND (i.inviter_id = ANY(:inviters) OR i.inviter_id = :u)"
                    ),
                    {"u": user_id, "since": since, "inviters": list(inviters)},
                )
                .scalars()
                .all()
            )
        return created, frozenset(linked)

    def complaints_by(self, user_id: UUID, since: datetime) -> list[Complaint]:
        """Disputes the user opened since `since`, against the other party of each loan."""
        with self._connect() as c:
            rows = c.execute(
                text(
                    "SELECT CASE WHEN t.borrower_id = :u THEN t.lender_id ELSE t.borrower_id END::text, "
                    "ec.opened_at FROM escalation_case ec JOIN borrowing_transaction t "
                    "ON t.id = ec.transaction_id WHERE ec.trigger_type = 'DISPUTE' "
                    "AND ec.raised_by = :u AND ec.opened_at >= :since"
                ),
                {"u": user_id, "since": since},
            ).all()
        return [Complaint(str(user_id), r[0], r[1]) for r in rows]
