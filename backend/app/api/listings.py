"""Listing endpoints (UC-B1, FR-B-01; plan item F9; DA-10 REST table).

POST /items and PATCH /items/{id} create, edit, draft, publish and pause a listing. Two small reads
support the create-and-edit screen (W22): GET /categories and GET /me/items (the member's own
listings, drafts included). Any approved member can list: lending is a role on a loan, not a kind
of account.
"""

import logging
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy import Engine

from app.api import schemas
from app.api.deps import current_actor, get_engine
from app.api.uploads import item_photos
from app.config.engine_config import load_engine_config
from app.domain.lifecycle.service import Actor
from app.domain.listings.service import ListingDraft, ListingService
from app.domain.search.embedding import ModelUnavailable, listing_text, text_hash, to_pgvector
from app.infra.db.embeddings import PostgresEmbeddingStore, table_exists
from app.infra.db.listings import PostgresListingStore
from app.infra.embedding import get_embedder

router = APIRouter(prefix="/api/v1")


def listing_out(item: dict[str, Any], viewer: UUID) -> dict[str, Any]:
    return {
        **{k: item[k] for k in schemas.ListingOut.model_fields if k in item},
        "deposit_amount": float(item["deposit_amount"]),
        "is_yours": item["owner_id"] == viewer,
    }


log = logging.getLogger(__name__)


def _service(store: PostgresListingStore, saved: list[UUID] | None = None) -> ListingService:
    days = load_engine_config().section("scheduler_b13")["listing_default_expiry_days"]
    return ListingService(
        store,
        now=datetime.now(UTC),
        default_expiry_days=float(days),
        on_saved=saved.append if saved is not None else None,
    )


def embed_listing(engine: Engine, item_id: UUID) -> None:
    """A9: embed a saved, published listing for meaning-based search right after the save, so it
    does not wait for the scheduler's backfill. Runs after the response; any failure only leaves
    the listing to the backfill job, which retries it (ADR-0016)."""
    embedder = get_embedder()
    if embedder is None:
        return
    try:
        with engine.begin() as conn:
            if not table_exists(conn):
                return
            store = PostgresEmbeddingStore(conn)
            row = store.item(item_id)
            if row is None or row["status"] != "PUBLISHED":
                return
            body = listing_text(row)
            [vector] = embedder.embed([body])
            store.upsert(row["id"], embedder.model_name, text_hash(body), to_pgvector(vector))
    except ModelUnavailable as exc:
        log.warning("listing %s left to the embedding backfill: %s", item_id, exc)


def _draft(body: schemas.ListingFields) -> ListingDraft:
    return ListingDraft(**{k: getattr(body, k) for k in schemas.ListingFields.model_fields})


@router.get("/categories", response_model=list[schemas.CategoryOut])
def categories(
    actor: Actor = Depends(current_actor), engine: Engine = Depends(get_engine)
) -> list[schemas.CategoryOut]:
    with engine.connect() as conn:
        return [schemas.CategoryOut(**c) for c in PostgresListingStore(conn).categories()]


@router.get("/me/items", response_model=list[schemas.MyListingOut])
def my_listings(
    actor: Actor = Depends(current_actor), engine: Engine = Depends(get_engine)
) -> list[schemas.MyListingOut]:
    with engine.connect() as conn:
        rows = PostgresListingStore(conn).owned_by(actor.user_id)
        photos = item_photos(conn, [r["id"] for r in rows])
    return [
        schemas.MyListingOut(
            **{**r, "deposit_amount": float(r["deposit_amount"])},
            photo_url=next(iter(photos.get(r["id"]) or []), None),
        )
        for r in rows
    ]


@router.post("/items", response_model=schemas.ListingOut, status_code=201)
def create_listing(
    body: schemas.ListingCreateIn,
    background: BackgroundTasks,
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> schemas.ListingOut:
    saved: list[UUID] = []
    with engine.begin() as conn:
        item = _service(PostgresListingStore(conn), saved).create(
            actor.user_id, body.community_id, _draft(body), publish=body.publish
        )
    for saved_id in saved:  # after the commit, so the embedding sees the saved text
        background.add_task(embed_listing, engine, saved_id)
    return schemas.ListingOut(**listing_out(item, actor.user_id))


@router.patch("/items/{item_id}", response_model=schemas.ListingOut)
def update_listing(
    item_id: UUID,
    body: schemas.ListingUpdateIn,
    background: BackgroundTasks,
    actor: Actor = Depends(current_actor),
    engine: Engine = Depends(get_engine),
) -> schemas.ListingOut:
    saved: list[UUID] = []
    with engine.begin() as conn:
        item = _service(PostgresListingStore(conn), saved).update(
            actor.user_id, item_id, _draft(body), body.status
        )
    for saved_id in saved:
        background.add_task(embed_listing, engine, saved_id)
    return schemas.ListingOut(**listing_out(item, actor.user_id))
