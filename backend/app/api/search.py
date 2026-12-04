"""Search endpoint (UC-B3; FR-S-02, FR-S-03; DA-10 REST table; plan item F10, then M9 and A9).

GET /search?q=&category=&community=&from=&to=&max_deposit=&condition=&sort=&page=
Results carry a reason line and the search `mode`, never a score (NFR-U-01).
"""

import logging
import time
from dataclasses import asdict
from datetime import UTC, date, datetime, timedelta
from datetime import time as day_start
from typing import Literal, cast
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import Connection, Engine
from sqlalchemy.exc import SQLAlchemyError

from app.api import schemas
from app.api.deps import current_actor, get_engine
from app.api.factors import lender_evidence, lender_ranking_values
from app.api.uploads import item_photos
from app.config.engine_config import load_engine_config
from app.domain.lifecycle.service import Actor
from app.domain.search.embedding import ModelUnavailable, to_pgvector
from app.domain.search.log import SearchLogger
from app.domain.search.service import PAGE_SIZE, SearchFilters, SearchResult, SearchService
from app.infra.db.embeddings import table_exists
from app.infra.db.search import PostgresSearchStore
from app.infra.db.search_log import PostgresSearchLogStore
from app.infra.embedding import get_embedder

router = APIRouter(prefix="/api/v1")
log = logging.getLogger(__name__)


def _day(d: date | None) -> datetime | None:
    return datetime.combine(d, day_start(0), tzinfo=UTC) if d else None


def search_service(conn: Connection) -> SearchService:
    ranking = load_engine_config().section("ranking_alg5")
    retrieval = ranking["retrieval"]
    return SearchService(
        PostgresSearchStore(conn),
        min_relevance=float(retrieval["min_relevance"]),
        candidate_pool=int(retrieval["candidate_pool"]),
        semantic_weight=float(retrieval["relevance_mix"]["semantic"]),
        keyword_weight=float(retrieval["relevance_mix"]["keyword"]),
        weights={k: float(v) for k, v in ranking["weights"].items() if k != "source"},
        freshness_half_life_days=float(ranking["freshness"]["half_life_days"]),
        lender_value=lambda owners: lender_ranking_values(conn, owners),
        prefix_min_chars=int(retrieval["prefix_min_chars"]),
        alt_name_similarity=float(retrieval["alt_name_similarity"]),
    )


def query_vector(conn: Connection, q: str) -> tuple[str | None, str | None]:
    """(vector, model) for meaning-based search, or (None, None) to stay keyword-only: no
    words, no model configured, no pgvector table, or the model failed (FR-S-02, A9)."""
    embedder = get_embedder()
    if not q.strip() or embedder is None or not table_exists(conn):
        return None, None
    try:
        [vector] = embedder.embed([q.strip()])
        return to_pgvector(vector), embedder.model_name
    except ModelUnavailable as exc:
        log.warning("meaning-based search failed for one query, keyword-only: %s", exc)
        return None, None


def _log(
    engine: Engine,
    actor: Actor,
    q: str,
    filters: SearchFilters,
    sort: str,
    found: SearchResult,
    latency_ms: int,
    page: int,
) -> UUID | None:
    """FR-S-05 log in its own transaction after the search; a failure here never fails the
    member's search (sequence (i)), it only leaves this query unlogged."""
    config_version = load_engine_config().config_version
    logged = {**{k: str(v) if v is not None else None for k, v in asdict(filters).items()}}
    logged.update(sort=sort, page=str(page))
    try:
        with engine.begin() as conn:
            return SearchLogger(PostgresSearchLogStore(conn), config_version).log_search(
                actor.user_id,
                q,
                logged,
                found.mode,
                found.results,
                latency_ms,
                offset=(page - 1) * PAGE_SIZE,
            )
    except SQLAlchemyError:
        log.warning("search log failed for one query; results were still returned")
        return None


@router.post("/search/{query_id}/clicks", status_code=202, response_model=schemas.ClickOut)
def record_click(
    query_id: UUID,
    body: schemas.ClickIn,
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> schemas.ClickOut:
    """UC-B3 step 6: the member opened a shown result. 404 for someone else's search or an item
    that was not shown."""
    config_version = load_engine_config().config_version
    with engine.begin() as conn:
        click = SearchLogger(PostgresSearchLogStore(conn), config_version).log_click(
            actor.user_id, query_id, body.item_id
        )
    return schemas.ClickOut(id=click)


@router.get("/search", response_model=schemas.SearchOut)
def search(
    q: str = Query(default="", max_length=200),
    category: int | None = Query(default=None),
    community: UUID | None = Query(default=None),
    from_: date | None = Query(default=None, alias="from"),
    to: date | None = Query(default=None),
    max_deposit: float | None = Query(default=None, ge=0),
    condition: Literal["NEW", "GOOD", "FAIR", "WORN"] | None = Query(default=None),
    sort: Literal["relevance", "evidence", "newest"] = Query(default="relevance"),
    page: int = Query(default=1, ge=1, le=50),
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> schemas.SearchOut:
    # `to` is the last day wanted, so the range ends at the start of the next day: a one-day
    # search (from = to) covers that whole day.
    end = _day(to + timedelta(days=1)) if to else None
    filters = SearchFilters(category, community, _day(from_), end, max_deposit, condition)
    started = time.perf_counter()
    with engine.connect() as conn:
        vector, model = query_vector(conn, q)
        found = search_service(conn).search(
            actor.user_id, q, filters, sort, page, query_vector=vector, model=model
        )
    latency_ms = int((time.perf_counter() - started) * 1000)
    query_id = _log(engine, actor, q, filters, sort, found, latency_ms, page)
    with engine.connect() as conn:
        evidence = lender_evidence(conn, sorted({r["owner_id"] for r in found.results}, key=str))
        photos = item_photos(conn, [r["id"] for r in found.results])
    return schemas.SearchOut(
        query_id=query_id,
        mode=cast(Literal["HYBRID", "KEYWORD_ONLY"], found.mode),
        total=found.total,
        results=[
            schemas.SearchResultOut(
                **{
                    k: r[k]
                    for k in schemas.SearchResultOut.model_fields
                    if k in r and k != "lender_evidence"
                },
                item_id=r["id"],
                lender_evidence=evidence[r["owner_id"]],
                photo_url=next(iter(photos.get(r["id"]) or []), None),
            )
            for r in found.results
        ],
    )
