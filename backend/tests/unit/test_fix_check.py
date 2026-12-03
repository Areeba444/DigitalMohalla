"""Location challenge and multi-fix plausibility rules (A11 hardening, TC-320 to TC-322).

Pure functions from `app.domain.membership.fix_check`, no database. Every fix is SYNTHETIC.
"""

from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.domain.membership.fix_check import (
    FixCheckConfig,
    TimedFix,
    check_fixes,
    issue_challenge,
    redeem_challenge,
)

CFG = FixCheckConfig()
SECRET = "unit-test-secret"  # noqa: S105 - not a real secret
T0 = datetime(2026, 12, 5, 10, 0, tzinfo=UTC)
M = 1 / 111_320  # one metre of latitude in degrees


def fixes(
    n: int = 3, step_m: float = 0.3, gap_s: float = 1.0, mock: bool = False
) -> list[TimedFix]:
    return [
        TimedFix(
            31.0 + (i % 2) * step_m * M,
            71.0,
            20.0 + i * (step_m > 0),
            T0 + timedelta(seconds=5 + i * gap_s),
            mock,
        )
        for i in range(n)
    ]


def test_tc320_a_challenge_is_bound_signed_timed_and_single_use() -> None:
    """Input: a token issued for (user, community). Expected: redeems once for them; not for another
    user or community, not after the TTL, not twice, not when tampered."""
    u, c = uuid4(), uuid4()
    token, expires = issue_challenge(SECRET, u, c, T0, CFG)
    assert expires == T0 + timedelta(seconds=CFG.challenge_ttl_s)
    assert redeem_challenge(token, SECRET, uuid4(), c, T0, CFG) is None
    assert redeem_challenge(token, SECRET, u, uuid4(), T0, CFG) is None
    late = T0 + timedelta(seconds=CFG.challenge_ttl_s + 1)
    assert redeem_challenge(token, SECRET, u, c, late, CFG) is None
    assert (
        redeem_challenge(token[:-1] + ("0" if token[-1] != "0" else "1"), SECRET, u, c, T0, CFG)
        is None
    )
    assert redeem_challenge(token, SECRET, u, c, T0, CFG) is not None
    assert redeem_challenge(token, SECRET, u, c, T0, CFG) is None  # already used
    assert redeem_challenge(None, SECRET, u, c, T0, CFG) is None


def test_tc321_plausible_fixes_give_one_combined_fix() -> None:
    """Input: three fixes 1 s apart with 0.3 m jitter. Expected: a median position, the worst accuracy,
    no reason. A mock flag on any fix passes straight through (CONFLICTING later)."""
    fix, reason = check_fixes(fixes(), T0, T0 + timedelta(seconds=10), CFG)
    assert reason is None and fix is not None
    assert fix.accuracy_m == 22.0 and not fix.mock_provider
    mocked, reason = check_fixes(fixes(step_m=0, mock=True), T0, T0 + timedelta(seconds=10), CFG)
    assert reason is None and mocked is not None and mocked.mock_provider


def test_tc322_implausible_fixes_name_their_reason() -> None:
    """Input: too few; before the challenge; same timestamps; frozen; a 500 m jump in 1 s.
    Expected: no fix and the matching reason word each time."""
    end = T0 + timedelta(seconds=10)
    assert check_fixes(fixes(n=2), T0, end, CFG) == (None, "too_few_fixes")
    early = T0 + timedelta(seconds=CFG.max_clock_skew_s + 60)
    assert check_fixes(fixes(), early, end + timedelta(seconds=120), CFG) == (
        None,
        "outside_time_window",
    )
    assert check_fixes(fixes(gap_s=0), T0, end, CFG) == (None, "not_spread_in_time")
    assert check_fixes(fixes(step_m=0), T0, end, CFG) == (None, "frozen_fixes")
    assert check_fixes(fixes(step_m=500), T0, end, CFG) == (None, "position_jumps")
