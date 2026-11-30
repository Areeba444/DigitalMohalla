"""Iteration 2 dataset coverage (DM18, plan item M6): every committed tier with the scenario cast
holds every UI state of the iteration 2 cast, with the rows each screen needs. Reads the committed
CSV files only. All data is SYNTHETIC."""

import csv
import json
from collections import Counter
from pathlib import Path

import pytest

DERIVED = Path(__file__).resolve().parents[3] / "data" / "derived"
TIERS = ["mini", "standard", "extended"]
UI_STATES = {
    "UI-A01", "UI-A02", "UI-A03", "UI-M01", "UI-M02", "UI-M03", "UI-M04", "UI-M05", "UI-L01",
    "UI-B01", "UI-B02", "UI-B03", "UI-B04", "UI-B05", "UI-B06", "UI-B07", "UI-B08", "UI-B09",
    "UI-C01", "UI-C02", "UI-C03", "UI-C04", "UI-C05",
}  # fmt: skip


def rows(tier: str, name: str) -> list[dict[str, str]]:
    with (DERIVED / tier / f"{name}.csv").open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def count(tier: str, name: str, col: str) -> Counter[str]:
    return Counter(r[col] for r in rows(tier, name))


@pytest.mark.parametrize("tier", TIERS)
def test_every_ui_state_is_in_the_tier(tier: str) -> None:
    assert {r["case_id"] for r in rows(tier, "labels/ui_states")} == UI_STATES


@pytest.mark.parametrize("tier", TIERS)
def test_statuses_the_screens_need(tier: str) -> None:
    assert {"ACTIVE", "PENDING_VERIFICATION", "SUSPENDED"} <= set(count(tier, "app_user", "status"))
    assert {"PENDING", "AWAITING_INFORMATION", "REJECTED", "APPROVED"} <= set(
        count(tier, "membership", "status")
    )
    assert {"OPEN", "MODERATED"} == set(count(tier, "community", "join_policy"))
    assert {"PUBLISHED", "DRAFT", "PENDING_REVIEW", "PAUSED", "EXPIRED", "REMOVED"} <= set(
        count(tier, "item", "status")
    )
    assert {
        "ASSESSED",
        "HELD_FOR_REVIEW",
        "ACCEPTED",
        "ACTIVE",
        "RETURN_INITIATED",
        "DISPUTED",
    } <= set(count(tier, "borrowing_transaction", "current_state"))
    assert {"OPEN", "AWAITING_INFORMATION", "APPEALED", "DECIDED", "REVERSED"} <= set(
        count(tier, "escalation_case", "status")
    )
    assert {"APPEAL_UPHELD", "APPEAL_OVERTURNED"} <= set(count(tier, "moderator_decision", "kind"))
    assert any(r["is_restricted"] == "true" for r in rows(tier, "category"))
    events = count(tier, "lifecycle_event", "event_type")
    assert events["counter_offered"] and events["extension_requested"] and events["reminder_sent"]


def test_every_tier_has_each_counter_offer_and_extension_outcome() -> None:
    for tier in TIERS:
        events = count(tier, "lifecycle_event", "event_type")
        for e in (
            "counter_accepted",
            "counter_declined",
            "extension_approved",
            "extension_declined",
        ):
            assert events[e] > 0, (tier, e)


@pytest.mark.parametrize("tier", TIERS)
def test_notifications_carry_no_location_and_are_told_once(tier: str) -> None:
    ns = rows(tier, "notification")
    assert ns
    keys = [(n["user_id"], n["dedupe_key"]) for n in ns]
    assert len(keys) == len(set(keys))
    bad = {"lat", "lng", "lon", "latitude", "longitude", "coordinates", "address", "location"}
    assert not any(bad & set(json.loads(n["payload"])) for n in ns)
