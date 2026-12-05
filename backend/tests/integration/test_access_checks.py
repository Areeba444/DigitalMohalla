"""Access checks from the iteration 2 review: who may open a listing, and a suspended account.

TC-326 and TC-328, input / expected / actual in each docstring. All users and items are synthetic.
"""

from uuid import UUID, uuid4

from fastapi.testclient import TestClient
from sqlalchemy import Engine, text

from app.domain.accounts.auth import hash_password
from tests.integration.conftest import World
from tests.integration.test_api import TEST_PASSWORD, client, login  # noqa: F401 - shared fixture
from tests.integration.test_listings import body


def outsider(engine: Engine) -> tuple[str, UUID]:
    """An ACTIVE user who belongs to no community."""
    email = f"outsider-{uuid4().hex[:8]}@example.test"
    with engine.begin() as c:
        uid = c.execute(
            text(
                "INSERT INTO app_user (display_name, email, password_hash, verification_level, "
                "status, is_synthetic) VALUES ('Outsider', :e, :h, 'CONTACT_VERIFIED', 'ACTIVE', "
                "true) RETURNING id"
            ),
            {"e": email, "h": hash_password(TEST_PASSWORD)},
        ).scalar_one()
    return email, uid


def test_tc326_a_listing_is_seen_only_inside_its_community(
    client: TestClient,  # noqa: F811
    world: World,
    engine: Engine,
) -> None:
    """Input: a published listing opened by a member, by a user of no community, and by a member
    the owner has blocked. Expected: 200, 404, 404 (the same answer as a missing item)."""
    owner = login(client, "borrower@example.test")
    item = client.post("/api/v1/items", json=body(world, engine), headers=owner)
    assert item.status_code == 201, item.text
    url = f"/api/v1/items/{item.json()['id']}"
    published = client.patch(
        url,
        json={"status": "PUBLISHED", "description": "Synthetic.", "condition": "GOOD"},
        headers=owner,
    )
    assert published.status_code == 200, published.text
    member = login(client, "borrower2@example.test")
    assert client.get(url, headers=member).status_code == 200
    stranger, _ = outsider(engine)
    assert client.get(url, headers=login(client, stranger)).status_code == 404
    with engine.begin() as c:
        c.execute(
            text("INSERT INTO user_block (blocker_id, blocked_id) VALUES (:a, :b)"),
            {"a": world.borrower, "b": world.borrower2},
        )
    try:
        assert client.get(url, headers=member).status_code == 404
    finally:
        with engine.begin() as c:
            c.execute(
                text("DELETE FROM user_block WHERE blocker_id = :a AND blocked_id = :b"),
                {"a": world.borrower, "b": world.borrower2},
            )


def test_tc328_a_suspended_account_is_refused_at_once(
    client: TestClient,  # noqa: F811
    engine: Engine,
) -> None:
    """Input: a user logs in, then is suspended while the token is still valid. Expected: 200
    before, 401 after (the account status is read on every request, not only at login)."""
    email, uid = outsider(engine)
    headers = login(client, email)
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 200
    with engine.begin() as c:
        c.execute(text("UPDATE app_user SET status = 'SUSPENDED' WHERE id = :u"), {"u": uid})
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401
