"""Community and membership endpoints (UC-A3, UC-A4; plan items F2 and F3; sequence (d)).

The join body carries location fixes taken after a one-time challenge (fix_check.py). They are checked
for plausibility and go to the LocalityVerifier in memory; they are never logged, stored or echoed
(NFR-PR-01); the response holds only the coarse outcome.
"""

import json
from collections.abc import Callable
from datetime import UTC, datetime
from typing import Literal, cast
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import Connection, Engine, text

from app.api import schemas
from app.api.deps import current_actor, get_engine
from app.config.engine_config import load_engine_config
from app.config.settings import get_settings
from app.domain.lifecycle.service import Actor
from app.domain.membership.fix_check import (
    FixCheckConfig,
    TimedFix,
    check_fixes,
    issue_challenge,
    redeem_challenge,
)
from app.domain.membership.locality import Fix, LocalityConfig
from app.domain.membership.service import JoinInput, MembershipService
from app.infra.db.membership import PostgresMembershipStore
from app.infra.db.notifications import PostgresNotifier

router = APIRouter(prefix="/api/v1")

LOCALITY_WORDS = {
    "VERIFIED": "Your location check and invitation agree.",
    "INCONCLUSIVE": "We could not confirm your location yet. A moderator will look at your "
    "request. This is not a negative finding.",
    "CONFLICTING": "Some signals did not match. A moderator will review your request; nothing "
    "has been rejected.",
}
Outcome = Literal["VERIFIED", "INCONCLUSIVE", "CONFLICTING"]


def _service(conn: Connection, engine: Engine) -> MembershipService:
    cfg = LocalityConfig.from_section(load_engine_config().section("locality_a11"))
    return MembershipService(
        PostgresMembershipStore(conn, audit_engine=engine),
        cfg,
        now=datetime.now(UTC),
        notifier=PostgresNotifier(conn),
        otp_built=bool(load_engine_config().section("registration_a1")["otp_built"]),
    )


@router.get("/communities", response_model=list[schemas.CommunityListOut])
def communities(
    query: str | None = Query(default=None, max_length=80),
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> list[schemas.CommunityListOut]:
    with engine.connect() as conn:
        rows = _service(conn, engine).communities(query)
    return [schemas.CommunityListOut(**r) for r in rows]


def _fix_check_cfg() -> FixCheckConfig:
    return FixCheckConfig.from_section(load_engine_config().section("locality_a11")["fix_check"])


def _secret() -> str:
    secret = get_settings().jwt_secret
    if not secret:
        raise HTTPException(status_code=503, detail="login is not configured")
    return secret


@router.post(
    "/communities/{community_id}/location-challenge",
    response_model=schemas.LocationChallengeOut,
    status_code=201,
)
def location_challenge(
    community_id: UUID, actor: Actor = Depends(current_actor)
) -> schemas.LocationChallengeOut:
    """A one-time challenge for the join check (replay protection). Nothing is stored."""
    cfg = _fix_check_cfg()
    token, expires = issue_challenge(_secret(), actor.user_id, community_id, datetime.now(UTC), cfg)
    return schemas.LocationChallengeOut(
        challenge=token,
        expires_at=expires,
        min_fixes=cfg.min_fixes,
        max_fixes=cfg.max_fixes,
        interval_ms=1000,
    )


def _challenge_ledger(engine: Engine, actor: Actor) -> Callable[[str, datetime], bool]:
    """Records each used challenge in the audit log, so a challenge stays used across restarts and
    workers. The advisory lock makes two simultaneous uses of one challenge take turns."""

    def mark_used(sig: str, expires: datetime) -> bool:
        with engine.begin() as conn:
            conn.execute(text("SELECT pg_advisory_xact_lock(hashtext(:s))"), {"s": sig})
            seen = conn.execute(
                text(
                    "SELECT 1 FROM audit_log WHERE action = 'location_challenge_used' "
                    "AND target_type = 'location_challenge' AND target_id = :s"
                ),
                {"s": sig},
            ).first()
            if seen:
                return False
            conn.execute(
                text(
                    "INSERT INTO audit_log (actor_id, authorisation, action, target_type, "
                    "target_id, new_value, outcome) VALUES (:a, 'member', "
                    "'location_challenge_used', 'location_challenge', :s, CAST(:v AS jsonb), "
                    "'SUCCESS')"
                ),
                {
                    "a": actor.user_id,
                    "s": sig,
                    "v": json.dumps({"expires_at": expires.isoformat()}),
                },
            )
        return True

    return mark_used


def _usable_fix(
    body: schemas.JoinIn, actor: Actor, community_id: UUID, engine: Engine
) -> tuple[Fix | None, str | None]:
    """The fix the geofence rule may use, or (None, reason). Coordinates stay in memory."""
    cfg = _fix_check_cfg()
    now = datetime.now(UTC)
    if body.fixes:
        issued = redeem_challenge(
            body.challenge,
            _secret(),
            actor.user_id,
            community_id,
            now,
            cfg,
            mark_used=_challenge_ledger(engine, actor),
        )
        if issued is None:
            return None, "challenge_invalid"
        fixes = [TimedFix(f.lat, f.lng, f.accuracy_m, f.at, f.mock_provider) for f in body.fixes]
        return check_fixes(fixes, issued, now, cfg)
    if body.fix is None:
        return None, None
    single = Fix(body.fix.lat, body.fix.lng, body.fix.accuracy_m, body.fix.mock_provider)
    if single.mock_provider or not cfg.require_challenge:
        return single, None  # the device itself reports a mock provider: still CONFLICTING
    return None, "no_challenge"


@router.post("/communities/{community_id}/join", response_model=schemas.JoinOut, status_code=201)
def join(
    community_id: UUID,
    body: schemas.JoinIn,
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> schemas.JoinOut:
    fix, fix_check = (
        (None, None) if body.permission_refused else _usable_fix(body, actor, community_id, engine)
    )
    with engine.begin() as conn:
        outcome = _service(conn, engine).request_join(
            actor.user_id,
            community_id,
            JoinInput(fix, body.permission_refused, body.invitation_code, fix_check),
        )
    r = outcome.locality
    return schemas.JoinOut(
        membership_id=outcome.membership_id,
        status=outcome.status,
        locality=schemas.LocalityOut(
            outcome=cast(Outcome, r.outcome),
            message=LOCALITY_WORDS[r.outcome],
            invitation_used=r.invitation_used,
        ),
    )


@router.post(
    "/communities/{community_id}/invitations",
    response_model=schemas.InvitationOut,
    status_code=201,
)
def invite(
    community_id: UUID,
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> schemas.InvitationOut:
    with engine.begin() as conn:
        code, expires = _service(conn, engine).issue_invitation(actor.user_id, community_id)
    return schemas.InvitationOut(code=code, expires_at=expires)


@router.get("/moderation/memberships", response_model=list[schemas.MembershipQueueOut])
def membership_queue(
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> list[schemas.MembershipQueueOut]:
    with engine.connect() as conn:
        rows = _service(conn, engine).queue(actor.user_id, actor.platform_role)
    return [schemas.MembershipQueueOut(**r) for r in rows]


@router.post(
    "/moderation/memberships/{membership_id}/decision",
    response_model=schemas.MembershipDecisionOut,
)
def decide_membership(
    membership_id: UUID,
    body: schemas.MembershipDecisionIn,
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> schemas.MembershipDecisionOut:
    with engine.begin() as conn:
        status = _service(conn, engine).decide(
            actor.user_id,
            actor.platform_role,
            membership_id,
            body.kind,
            body.reason,
            body.reverses_decision_id,
        )
    return schemas.MembershipDecisionOut(membership_id=membership_id, status=status)
