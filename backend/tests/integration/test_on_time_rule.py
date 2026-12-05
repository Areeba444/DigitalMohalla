"""One "on time" rule: the borrower's return_initiated against due_at (review A1, ADR-0017; TC-334).

Before revision 0005 a normal close compared return_confirmed with due_at, so a lender who
confirmed late made the borrower late. The due date is moved here with a direct UPDATE so the
test does not have to wait for a real deadline. All users and items are synthetic.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine, text

from tests.integration.conftest import World
from tests.integration.test_api import client, dates, login  # noqa: F401 - shared fixture


def returned_with_due(
    api: TestClient, world: World, engine: Engine, item: int, start: int, shift: str
) -> str:
    """A loan up to RETURN_INITIATED, then due_at set to return_initiated + `shift`, then both
    parties confirm the return. Returns the outcome recorded by transaction_closed."""
    b, lender = login(api, "borrower@example.test"), login(api, "lender@example.test")
    txn = api.post(
        "/api/v1/requests", json={"item_id": str(world.items[item]), **dates(start, 1)}, headers=b
    ).json()["transaction_id"]
    api.post(f"/api/v1/requests/{txn}/accept", headers=lender)
    api.post(f"/api/v1/transactions/{txn}/handover/checklist", json={}, headers=lender)
    api.post(f"/api/v1/transactions/{txn}/handover/confirm", headers=b)
    assert api.post(f"/api/v1/transactions/{txn}/return", headers=b).json()["state"] == (
        "RETURN_INITIATED"
    )
    with engine.begin() as c:
        c.execute(
            text(
                "UPDATE borrowing_transaction SET due_at = (SELECT occurred_at FROM lifecycle_event "
                "WHERE stream_id = :t AND event_type = 'return_initiated') + CAST(:s AS interval) "
                "WHERE id = :t"
            ),
            {"t": txn, "s": shift},
        )
    api.post(f"/api/v1/transactions/{txn}/return/confirm", headers=lender)
    done = api.post(f"/api/v1/transactions/{txn}/return/confirm", headers=b)
    assert done.json()["state"] == "COMPLETED", done.text
    with engine.connect() as c:
        return str(
            c.execute(
                text(
                    "SELECT payload ->> 'outcome' FROM lifecycle_event "
                    "WHERE stream_id = :t AND event_type = 'transaction_closed'"
                ),
                {"t": txn},
            ).scalar_one()
        )


def test_tc334_on_time_is_decided_when_the_borrower_starts_the_return(
    client: TestClient,  # noqa: F811
    world: World,
    engine: Engine,
) -> None:
    """Input: (a) due 1 ms after the borrower started the return, confirmed after it; (b) due
    1 s before the return started. Expected: (a) on_time although the confirmation came after the
    due date; (b) late."""
    assert returned_with_due(client, world, engine, 13, 460, "1 millisecond") == "on_time"
    assert returned_with_due(client, world, engine, 14, 470, "-1 second") == "late"
