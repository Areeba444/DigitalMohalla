"""Location challenge and multi-fix plausibility check (A11 hardening against spoofed locations).

Plain-language summary. Before the join check, the app asks the server for a one-time challenge.
It then takes several location fixes a second or so apart and sends them back with the challenge.
The server checks two things before the geofence rule runs:

1. The challenge is genuine, for this member and community, recent, and not used before. This stops
   a recorded "good" fix from being replayed later.
2. The fixes look like a real phone: they were taken after the challenge was issued, they are spread
   over a few seconds, they are not all exactly identical (real GPS always jitters a little), and they
   do not jump faster than a person can move.

A fix that fails a check is not usable, so the geofence signal becomes UNAVAILABLE and the outcome is
INCONCLUSIVE: a moderator decides. Nothing is rejected automatically (FR-A-08), because a careful
spoofer can pass these checks and a genuine phone can occasionally fail one. A device that reports a
mock-location provider is still CONFLICTING, as before (decision table, `locality.decide`).

Privacy (NFR-PR-01): the fixes live only in memory here. The result is the same coarse signal as
before plus a short reason word, which goes to the audit log; no coordinate is stored or returned.

Parameters: config section `locality_a11.fix_check` (initial, unvalidated values; NFR-Q-04).
"""

import hashlib
import hmac
import math
import secrets
import threading
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta
from statistics import median
from typing import Any
from uuid import UUID

from app.domain.membership.locality import Fix

# Short reason words for the audit log, in the order they are checked.
REASONS = (
    "no_challenge",  # a single fix with no challenge: cannot be tied to this attempt
    "challenge_invalid",  # forged, for another member or community, expired or already used
    "too_few_fixes",
    "outside_time_window",  # taken before the challenge or after the request (replay, clock drift)
    "not_spread_in_time",  # timestamps repeat or cover less than min_span_s
    "frozen_fixes",  # identical positions and accuracy: typical of a location-spoofing app
    "position_jumps",  # implied speed between two fixes is above max_speed_mps
)


@dataclass(frozen=True)
class FixCheckConfig:
    require_challenge: bool = True
    challenge_ttl_s: int = 120
    min_fixes: int = 3
    max_fixes: int = 8
    min_span_s: float = 2.0
    max_clock_skew_s: float = 30.0
    still_epsilon_m: float = 0.05
    max_speed_mps: float = 50.0

    @classmethod
    def from_section(cls, section: dict[str, Any]) -> "FixCheckConfig":
        return cls(
            require_challenge=bool(section["require_challenge"]),
            challenge_ttl_s=int(section["challenge_ttl_s"]),
            min_fixes=int(section["min_fixes"]),
            max_fixes=int(section["max_fixes"]),
            min_span_s=float(section["min_span_s"]),
            max_clock_skew_s=float(section["max_clock_skew_s"]),
            still_epsilon_m=float(section["still_epsilon_m"]),
            max_speed_mps=float(section["max_speed_mps"]),
        )


@dataclass(frozen=True)
class TimedFix:
    """One fix with the time the device took it. Lives only in memory."""

    lat: float
    lng: float
    accuracy_m: float
    at: datetime
    mock_provider: bool = False


# ------------------------------------------------------------------------- the one-time challenge
# Fallback memory of used challenges, for callers without a database (unit tests). The API passes
# `mark_used`, which records each use in the database, so a restart or a second worker cannot
# accept the same challenge again.
_used: dict[str, datetime] = {}  # signature -> expiry
_lock = threading.Lock()


def _mark_used_in_memory(sig: str, expires: datetime, now: datetime) -> bool:
    with _lock:
        for k in [k for k, exp in _used.items() if exp < now]:
            del _used[k]  # forget expired ones; they would fail the time check anyway
        if sig in _used:
            return False
        _used[sig] = expires
    return True


def _sign(secret: str, payload: str) -> str:
    return hmac.new(secret.encode(), payload.encode(), hashlib.sha256).hexdigest()[:32]


def issue_challenge(
    secret: str, user_id: UUID, community_id: UUID, now: datetime, cfg: FixCheckConfig
) -> tuple[str, datetime]:
    """A signed, single-use token tied to this member, community and moment."""
    payload = f"{user_id}.{community_id}.{int(now.timestamp())}.{secrets.token_hex(8)}"
    return f"{payload}.{_sign(secret, payload)}", now + timedelta(seconds=cfg.challenge_ttl_s)


def redeem_challenge(
    token: str | None,
    secret: str,
    user_id: UUID,
    community_id: UUID,
    now: datetime,
    cfg: FixCheckConfig,
    mark_used: Callable[[str, datetime], bool] | None = None,
) -> datetime | None:
    """The time the challenge was issued, or None if it is not valid. Marks it used.

    `mark_used(signature, expires)` records the use and returns False if it was already used."""
    parts = (token or "").split(".")
    if len(parts) != 5:
        return None
    payload, sig = ".".join(parts[:4]), parts[4]
    if not hmac.compare_digest(sig, _sign(secret, payload)):
        return None
    if parts[0] != str(user_id) or parts[1] != str(community_id):
        return None
    try:
        issued = datetime.fromtimestamp(int(parts[2]), tz=now.tzinfo)
    except ValueError:
        return None
    expires = issued + timedelta(seconds=cfg.challenge_ttl_s)
    if not issued - timedelta(seconds=cfg.max_clock_skew_s) <= now <= expires:
        return None
    first_use = mark_used(sig, expires) if mark_used else _mark_used_in_memory(sig, expires, now)
    return issued if first_use else None


# ------------------------------------------------------------------------- the plausibility rules
def _metres(a: TimedFix, b: TimedFix) -> float:
    k = 111_320.0
    dy = (b.lat - a.lat) * k
    dx = (b.lng - a.lng) * k * math.cos(math.radians(a.lat))
    return math.hypot(dx, dy)


def check_fixes(
    fixes: list[TimedFix], issued_at: datetime, received_at: datetime, cfg: FixCheckConfig
) -> tuple[Fix | None, str | None]:
    """One combined fix for the geofence rule, or (None, reason) when the fixes are not plausible.

    The combined fix is the median position, the worst reported accuracy (so the boundary band is
    never narrower than the weakest fix) and the mock flag if any fix carried it."""
    if len(fixes) < cfg.min_fixes:
        return None, "too_few_fixes"
    fixes = sorted(fixes[: cfg.max_fixes], key=lambda f: f.at)
    combined = Fix(
        lat=median(f.lat for f in fixes),
        lng=median(f.lng for f in fixes),
        accuracy_m=max(f.accuracy_m for f in fixes),
        mock_provider=any(f.mock_provider for f in fixes),
    )
    if combined.mock_provider:
        return combined, None  # the device says so itself: CONFLICTING via the decision table
    skew = timedelta(seconds=cfg.max_clock_skew_s)
    if any(not issued_at - skew <= f.at <= received_at + skew for f in fixes):
        return None, "outside_time_window"
    gaps = [(b.at - a.at).total_seconds() for a, b in zip(fixes, fixes[1:], strict=False)]
    if any(g <= 0 for g in gaps) or sum(gaps) < cfg.min_span_s:
        return None, "not_spread_in_time"
    first = fixes[0]
    if all(_metres(first, f) <= cfg.still_epsilon_m for f in fixes) and (
        len({f.accuracy_m for f in fixes}) == 1
    ):
        return None, "frozen_fixes"
    for (a, b), g in zip(zip(fixes, fixes[1:], strict=False), gaps, strict=True):
        if _metres(a, b) / g > cfg.max_speed_mps:
            return None, "position_jumps"
    return combined, None
