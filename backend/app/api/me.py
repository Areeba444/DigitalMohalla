"""GET /auth/me: who is signed in, with their role and memberships (UC-A2, NFR-S-02).

The app uses this to show the signed-in name and to show the moderator console only to moderators
and admins. No e-mail, phone or location is returned (NFR-PR-01, TC-58). It changes nothing on the server: every moderation and admin endpoint still checks the
role itself, so hiding the console is a convenience, not the protection.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import Engine, text

from app.api import schemas
from app.api.deps import current_actor, get_engine
from app.domain.lifecycle.service import Actor

router = APIRouter(prefix="/api/v1")


@router.get("/auth/me", response_model=schemas.MeOut)
def me(
    actor: Actor = Depends(current_actor), engine: Engine = Depends(get_engine)
) -> schemas.MeOut:
    with engine.connect() as conn:
        user = (
            conn.execute(
                text(
                    "SELECT id, display_name, platform_role::text AS platform_role, "
                    "verification_level::text AS verification_level, status::text AS status "
                    "FROM app_user WHERE id = :u"
                ),
                {"u": actor.user_id},
            )
            .mappings()
            .first()
        )
        if user is None:
            raise HTTPException(status_code=401, detail="not logged in")
        rows = conn.execute(
            text(
                "SELECT m.community_id, c.name AS community_name, m.role::text AS role, "
                "m.status::text AS status FROM membership m JOIN community c ON c.id = m.community_id "
                "WHERE m.user_id = :u ORDER BY m.requested_at, m.id"
            ),
            {"u": actor.user_id},
        ).mappings()
        memberships = [schemas.MeMembershipOut(**r) for r in rows]
    moderates = [m for m in memberships if m.role == "MODERATOR" and m.status == "APPROVED"]
    return schemas.MeOut(
        id=user["id"],
        name=user["display_name"],
        platform_role=user["platform_role"],
        verification_level=user["verification_level"],
        status=user["status"],
        memberships=memberships,
        can_moderate=user["platform_role"] == "ADMIN" or bool(moderates),
        is_admin=user["platform_role"] == "ADMIN",
    )
