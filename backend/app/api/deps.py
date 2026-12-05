"""API dependencies: database engine, one-transaction-per-command, and the logged-in actor."""

from collections.abc import Callable
from datetime import UTC, datetime
from typing import TypeVar

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import Engine, text

from app.config.engine_config import load_engine_config
from app.config.settings import get_settings
from app.domain.accounts.auth import InvalidCredentials, decode_token
from app.domain.assurance.engine import AssuranceEngine
from app.domain.lifecycle.ports import IAssess
from app.domain.lifecycle.service import Actor, BorrowingService
from app.domain.moderation.cases import CaseService
from app.infra.db.cases import PostgresCaseStore
from app.infra.db.evidence import PostgresEvidenceSource
from app.infra.db.notifications import PostgresNotifier
from app.infra.eventstore.postgres import PostgresAuditLog, PostgresLifecycleStore

T = TypeVar("T")
bearer = HTTPBearer(auto_error=False)


class Commands:
    """Runs a command in its own DB transaction: commit on success, roll back on any error."""

    def __init__(self, engine: Engine, assess: IAssess) -> None:
        self.engine = engine
        self.assess = assess
        config = load_engine_config()
        self.config_version = config.config_version
        self.timeout_ms = int(config.section("decision_policy_alg4").get("engine_timeout_ms", 2000))
        self.response_hours = float(
            config.section("scheduler_b13")["party_response_deadline_hours"]
        )

    def run(self, fn: Callable[[BorrowingService], T]) -> T:
        with self.engine.begin() as conn:
            service = BorrowingService(
                PostgresLifecycleStore(conn),
                self.assess,
                PostgresAuditLog(self.engine),
                config_version=self.config_version,
                engine_timeout_ms=self.timeout_ms,
                notifier=PostgresNotifier(conn),
                cases=CaseService(
                    PostgresCaseStore(conn),
                    now=datetime.now(UTC),
                    response_hours=self.response_hours,
                    notifier=PostgresNotifier(conn),
                ),
            )
            return fn(service)


def get_commands(request: Request) -> Commands:
    return Commands(request.app.state.engine, request.app.state.assess)


def get_engine(request: Request) -> Engine:
    engine: Engine = request.app.state.engine
    return engine


def default_assessor(db: Callable[[], Engine]) -> IAssess:
    """The real assurance engine (Slice B); `db` returns the app's engine once it exists."""
    return AssuranceEngine(PostgresEvidenceSource(db), load_engine_config())


def current_actor(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> Actor:
    """The signed-in account, checked against the database on every request (NFR-S-02).

    The token only says who the caller is. Their status and platform role are read fresh, so a
    suspended, banned or demoted account loses access at once instead of when the token expires."""
    secret = get_settings().jwt_secret
    if credentials is None or not secret:
        raise HTTPException(status_code=401, detail="not logged in")
    try:
        claimed = decode_token(credentials.credentials, secret)
    except InvalidCredentials as exc:
        raise HTTPException(status_code=401, detail="not logged in") from exc
    engine: Engine | None = getattr(request.app.state, "engine", None)
    if engine is None:
        raise HTTPException(status_code=503, detail="the database is not configured")
    with engine.connect() as conn:
        row = conn.execute(
            text("SELECT status::text, platform_role::text FROM app_user WHERE id = :u"),
            {"u": claimed.user_id},
        ).first()
    interim = not load_engine_config().section("registration_a1")["otp_built"]
    allowed = ("ACTIVE", "PENDING_VERIFICATION") if interim else ("ACTIVE",)
    if row is None or row[0] not in allowed:
        raise HTTPException(status_code=401, detail="not logged in")
    return Actor(claimed.user_id, row[1])
