"""The engine timeout stops the work, not only the wait (review A13, FR-T-07; TC-332, TC-333).

A Python thread cannot be killed, so the engine checks its deadline between steps and inside the
k-hop search. These tests show a timed-out assessment ends its worker soon after the deadline.
"""

import threading
import time
from uuid import uuid4

import pytest

from app.domain.assurance.indirect.khop import find_paths
from app.domain.lifecycle.ports import (
    AssessmentRequest,
    AssessmentResult,
    EngineTimeout,
    TransactionView,
    check_deadline,
    remaining_ms,
    run_with_deadline,
)
from app.domain.lifecycle.service import BorrowingService


def test_tc332_a_huge_khop_search_stops_at_the_deadline() -> None:
    """Input: every simple path of up to 8 hops in a complete graph of 40 nodes (far too many to
    list) with a 50 ms deadline. Expected: EngineTimeout well within a second."""
    nodes = [str(n) for n in range(40)]
    graph = {a: {b: 0.9 for b in nodes if b != a} for a in nodes}
    started = time.monotonic()
    with pytest.raises(EngineTimeout):
        run_with_deadline(started + 0.05, find_paths, graph, "0", "39", 8)
    assert time.monotonic() - started < 1.0


class LoopingEngine:
    """An engine stuck in work that checks its deadline, as the real engine does between steps."""

    def __init__(self) -> None:
        self.finished = threading.Event()

    def assess(self, request: AssessmentRequest) -> AssessmentResult:
        try:
            while True:
                check_deadline()
                time.sleep(0.005)
        finally:
            self.finished.set()


def test_tc333_a_timed_out_assessment_frees_its_worker() -> None:
    """Input: the service runs an engine that never finishes, with a 50 ms timeout. Expected: the
    caller gets EngineTimeout and the worker thread itself ends shortly after (it used to run on)."""
    engine = LoopingEngine()
    service = BorrowingService(
        None,  # type: ignore[arg-type]
        engine,
        None,  # type: ignore[arg-type]
        config_version="test",
        engine_timeout_ms=50,
    )
    view = TransactionView(
        uuid4(), uuid4(), uuid4(), uuid4(), uuid4(), "LOW", 1, "REQUESTED", 1, None, None
    )
    with pytest.raises(EngineTimeout):
        service._run_engine(view)
    assert engine.finished.wait(timeout=1.0), "the worker kept running after the timeout"


def test_no_deadline_outside_an_assessment() -> None:
    assert remaining_ms() is None
    check_deadline()  # no deadline set: never raises
