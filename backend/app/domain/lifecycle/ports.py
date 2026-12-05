"""Interfaces between Module 3 (lifecycle) and its neighbours (Architecture_Design.md section 3).

Slice A runs with stubs behind these interfaces; later slices replace them without touching the
lifecycle service (class model, design reasoning).
"""

import time
from collections.abc import Callable
from contextlib import AbstractContextManager
from contextvars import ContextVar
from dataclasses import dataclass, field
from typing import Any, Protocol
from uuid import UUID


class EngineTimeout(Exception):
    """The assurance engine did not answer within `engine_timeout_ms` (FR-T-07)."""


# A Python thread cannot be stopped from outside, so the engine stops itself: the lifecycle service
# runs each assessment with a deadline, the engine calls check_deadline() between its steps and in
# the k-hop search, and every evidence query gets a statement timeout of the time that is left.
_deadline: ContextVar[float | None] = ContextVar("engine_deadline", default=None)


def run_with_deadline[R](deadline: float, fn: Callable[..., R], *args: Any) -> R:
    """Runs fn(*args) with a time.monotonic() deadline visible to check_deadline()."""
    token = _deadline.set(deadline)
    try:
        return fn(*args)
    finally:
        _deadline.reset(token)


def remaining_ms() -> int | None:
    """Milliseconds left before the deadline (at least 1), or None when no deadline is set."""
    d = _deadline.get()
    return None if d is None else max(1, int((d - time.monotonic()) * 1000))


def check_deadline() -> None:
    """Raises EngineTimeout once the current assessment's deadline has passed."""
    d = _deadline.get()
    if d is not None and time.monotonic() > d:
        raise EngineTimeout("assessment stopped at its deadline")


@dataclass(frozen=True)
class AssessmentRequest:
    transaction_id: UUID
    borrower_id: UUID
    lender_id: UUID
    item_id: UUID
    value_band: str
    category_id: int
    config_version: str
    duration_days: float | None = None  # requested loan length, for similarity weighting (FR-T-03)


@dataclass(frozen=True)
class AssessmentResult:
    """Output of IAssess. Trust evidence and manipulation risk are separate fields, never merged."""

    assurance_state: str
    policy_decision: str
    rule_fired: str
    hold_reason: str | None
    explanation: str
    config_version: str
    manipulation_risk: int = 0
    manipulation_level: int = 1
    manipulation_corroborated: bool = False
    posterior_mean: float | None = None
    ci90_low: float | None = None
    ci90_high: float | None = None
    effective_evidence: float | None = None
    direct_evidence: dict[str, Any] = field(default_factory=dict)
    indirect_evidence: dict[str, Any] = field(default_factory=dict)
    manipulation_signals: list[Any] = field(default_factory=list)
    safeguards: list[Any] = field(default_factory=list)


class IAssess(Protocol):
    """Module 5 boundary: raises EngineTimeout (or any exception) on failure."""

    def assess(self, request: AssessmentRequest) -> AssessmentResult: ...


@dataclass(frozen=True)
class TransactionView:
    """What the service needs to know about one transaction (read model)."""

    id: UUID
    item_id: UUID
    borrower_id: UUID
    lender_id: UUID
    community_id: UUID
    value_band: str
    category_id: int
    state: str | None
    version: int
    hold_reason: str | None
    due_at: Any
    duration_days: float | None = None


class LifecycleStore(Protocol):
    """Persistence used by BorrowingService. Implemented by PostgresLifecycleStore (infra)."""

    def create_request(
        self, *, item_id: UUID, borrower_id: UUID, lender_id: UUID, period: str, message: str | None
    ) -> UUID: ...

    def append(
        self,
        stream_id: UUID,
        event_type: str,
        new_state: str,
        *,
        actor_id: UUID | None,
        authorisation: str,
        payload: dict[str, Any] | None = None,
        evidence_refs: dict[str, Any] | None = None,
        config_version: str | None = None,
    ) -> int: ...

    def view(self, transaction_id: UUID) -> TransactionView: ...

    def locality_outcome(self, user_id: UUID, community_id: UUID) -> str: ...

    def insert_assessment(self, transaction_id: UUID, result: AssessmentResult) -> UUID: ...

    def insert_condition_report(
        self,
        transaction_id: UUID,
        *,
        phase: str,
        reporter_id: UUID,
        reporter_role: str,
        condition_agreed: bool,
        checklist: dict[str, Any],
        deposit_received: bool | None,
        notes: str | None,
    ) -> UUID: ...

    def last_event(self, transaction_id: UUID, event_type: str) -> dict[str, Any] | None: ...

    def overlapping_pending(self, transaction_id: UUID) -> list[UUID]: ...

    def item(self, item_id: UUID) -> dict[str, Any]: ...

    def latest_assessment(self, transaction_id: UUID) -> dict[str, Any] | None: ...

    def open_case(self, transaction_id: UUID) -> dict[str, Any] | None:
        """The transaction's escalation case that is still OPEN or AWAITING_INFORMATION, if any."""
        ...

    def latest_case(self, transaction_id: UUID) -> dict[str, Any] | None:
        """The transaction's most recent escalation case in any status, if any."""
        ...

    # moderation (UC-I4)
    def case_by_id(self, case_id: UUID) -> dict[str, Any] | None: ...

    def is_moderator(self, user_id: UUID, community_id: UUID) -> bool: ...

    def insert_decision(
        self,
        case_id: UUID,
        *,
        decided_by: UUID,
        decider_role: str,
        kind: str,
        reason: str,
        safeguards: list[dict[str, Any]],
        resolved_outcome: dict[str, Any] | None,
    ) -> UUID: ...

    def decisions(self, case_id: UUID) -> list[dict[str, Any]]: ...

    def open_cases_for(self, user_id: UUID, every_community: bool) -> list[dict[str, Any]]: ...

    def imposed_safeguards(self, transaction_id: UUID) -> list[Any]: ...

    def savepoint(self) -> AbstractContextManager[Any]: ...

    def list_for_lender(self, lender_id: UUID, state: str | None) -> list[dict[str, Any]]: ...

    def booked_periods(self, item_id: UUID) -> list[str]: ...

    def events(self, transaction_id: UUID) -> list[dict[str, Any]]: ...

    def list_items_for(self, user_id: UUID) -> list[dict[str, Any]]: ...

    def list_for_member(self, user_id: UUID) -> list[dict[str, Any]]: ...

    def details(self, transaction_id: UUID) -> dict[str, Any]: ...

    def latest_reports(self, transaction_id: UUID) -> dict[tuple[str, str], dict[str, Any]]: ...

    def has_reviewed(self, transaction_id: UUID, user_id: UUID) -> bool: ...

    def record_outcomes(self, event_id: int) -> int:
        """Write the verified outcomes of a closing event (FR-B-15); returns rows added."""
        ...

    def refresh_trust_edges(self, transaction_id: UUID) -> int:
        """Recompute the trust edges between the two parties (ADR-0006); returns rows written."""
        ...


class AuditLog(Protocol):
    """Records rejected commands outside the command's own transaction (suite 1, FR-M-05)."""

    def record_rejection(
        self,
        *,
        actor_id: UUID | None,
        authorisation: str,
        action: str,
        transaction_id: UUID,
        reason: str,
    ) -> None: ...
