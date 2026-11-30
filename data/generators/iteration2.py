"""Iteration 2 cast: everything the iteration 2 screens need that ordinary history does not produce.

Every case is small, named and SYNTHETIC. Built in every tier with the scenario cast (mini, standard,
extended), after the background, so it never takes an item a background loan needed.

What it adds (UI screen in brackets; schema v2.4):
- Accounts in each status: registered but unverified (A1, OTP pending), contact-verified and waiting
  to join, suspended (login refused), and a member someone has blocked (A7).
- Joining (W9 to W11): one community with join_policy OPEN; join requests PENDING, AWAITING_INFORMATION
  (a moderator asked for more) and REJECTED, an approval by a moderator and an automatic OPEN approval,
  with the invitations and coarse locality results they used, and the membership decisions.
- Listings (W22): DRAFT, PENDING_REVIEW, PAUSED, EXPIRED and REMOVED items, and an item in a restricted
  category (is_restricted; its required level comes from the category, as the listing service sets it).
- Loans in progress (W1 to W4, W13, W14, W17): waiting for the lender, an open counter-offer, held for
  review, accepted, out with the borrower, an extension waiting for the lender, overdue with both
  reminders sent, and a return started.
- Cases (W6, W7, W18, W20): a dispute waiting for a party's information, a dispute with both parties'
  statements, an appeal waiting for a second decision, an appeal upheld and an appeal overturned.

Rows the running services write as a side effect (notifications) are derived from these events in
build.py with the same types, payloads and dedupe keys as the services on `develop`.
"""

from __future__ import annotations

import hashlib
from datetime import timedelta
from typing import Any

import texts
from cast import cast_item, cast_user, hist_loan
from common import REF_DATE, rng_for, uid
from world import DisputePlan, LoanPlan, Txn, World

RESTRICTED_CATEGORY = "valuables"


def _code_hash(code: str) -> str:
    return "\\x" + hashlib.sha256(code.encode()).hexdigest()


def _loan(w: World, borrower: str, lender: str, item: str, hours_ago: float, **kw: Any) -> Txn:
    """A loan requested `hours_ago` before the reference date, with any LoanPlan fields."""
    plan = LoanPlan(
        borrower=borrower,
        lender=lender,
        item=item,
        t_request=REF_DATE - timedelta(hours=hours_ago),
        duration_days=kw.pop("duration_days", 3),
        lead_h=kw.pop("lead_h", 20.0),
        respond_h=kw.pop("respond_h", 3.0),
        **kw,
    )
    return w.add_loan(plan)


def _ui_case(w: World, case_id: str, what: str, screen: str, **ids: str) -> None:
    w.ui_states.append({"case_id": case_id, "what": what, "screen": screen, **ids})


def build_iteration2(w: World, c1: str, c2: str) -> None:
    rng = rng_for(w.seed, "iteration2")

    # ---------------------------------------------------------------- people
    # a lender and borrowers with a little history, so their loans are assessed like anyone's
    cast_user(w, "it2.lender", c1, 300, archetype="cast_lender", p_on_time=0.95, p_cond=0.95)
    for k in range(1, 9):
        cast_user(w, f"it2.b{k}", c1, 260, archetype="cast_reliable", p_on_time=0.92, p_cond=0.9)
    shelf = [
        ("Cordless Drill", 6000, "tools"),
        ("Folding Table", 3000, "furniture"),
        ("Pressure Washer", 14000, "tools"),
        ("Camping Stove", 4500, "outdoor"),
        ("Tile Cutter", 7000, "tools"),
        ("Badminton Set", 1500, "sports"),
        ("Steam Iron", 2500, "appliances"),
        ("Projector Screen", 8000, "electronics"),
        ("Extension Ladder", 9000, "tools"),
        ("Pedestal Fan", 5000, "appliances"),
        ("Gaming Console", 60000, "electronics"),
        ("Car Jack", 4000, "tools"),
        ("Mixer Grinder", 5500, "appliances"),
        ("Tent, 4-person", 9500, "outdoor"),
    ]
    for k, (title, value, cat) in enumerate(shelf, start=1):
        cast_item(w, f"it2.lender.i{k}", "it2.lender", title, value, cat)
    for k in range(1, 9):  # two or three earlier loans each, spread over the cast lenders
        for n, ago in enumerate((200, 140, 90)[: 2 + k % 2]):
            for off in range(5):
                try:
                    hist_loan(w, f"it2.b{k}", f"cast.L{1 + (k + n + off) % 5}", ago, key=f"it2h{n}")
                    break
                except RuntimeError:  # that lender's items are all booked then; try the next
                    continue

    # accounts in each status
    cast_user(
        w,
        "it2.unverified",
        c1,
        3,
        verification="UNVERIFIED",
        status="PENDING_VERIFICATION",
        joined=False,
    )
    cast_user(w, "it2.contact", c1, 6, verification="CONTACT_VERIFIED", joined=False)
    cast_user(w, "it2.awaiting", c1, 8, verification="CONTACT_VERIFIED", joined=False)
    cast_user(w, "it2.rejected", c1, 12, verification="CONTACT_VERIFIED", joined=False)
    cast_user(w, "it2.newjoin", c1, 20, verification="CONTACT_VERIFIED")
    cast_user(w, "it2.openjoin", c2, 15, verification="CONTACT_VERIFIED")
    cast_user(w, "it2.suspended", c1, 220, archetype="cast_reliable", status="SUSPENDED")
    cast_user(w, "it2.blocked", c1, 120, archetype="cast_reliable")
    hist_loan(w, "it2.suspended", "cast.L3", 150, key="it2s")
    w.blocks.append(
        {"blocker": "cast.L4", "blocked": "it2.blocked", "at": REF_DATE - timedelta(days=9)}
    )
    _ui_case(
        w,
        "UI-A01",
        "Registered, OTP not done (PENDING_VERIFICATION)",
        "A1, login",
        user="it2.unverified",
    )
    _ui_case(w, "UI-A02", "Suspended account: sign-in refused", "login", user="it2.suspended")
    _ui_case(
        w,
        "UI-A03",
        "Blocked by cast.L4: L4's items are hidden from this member",
        "A7, search",
        user="it2.blocked",
    )

    # ---------------------------------------------------------------- joining
    w.open_policy.add(c2)
    inv = []
    for k, (inviter, days_ago, life) in enumerate(
        [
            ("cast.L1", 25, 14),
            ("cast.L2", 10, 14),
            ("cast.L3", 4, 14),
            ("cast.L3", 40, 14),
            ("cast.L5", 20, 14),
        ],
        start=1,
    ):
        created = REF_DATE - timedelta(days=days_ago)
        comm = w.users[inviter].community
        rec = {
            "alias": f"INV{k}",
            "community": comm,
            "inviter": inviter,
            "code_hash": _code_hash(f"synthetic-invite-{w.tier}-{k}"),
            "created_at": created,
            "expires_at": created + timedelta(days=life),
        }
        w.invitations.append(rec)
        inv.append(rec)
    # INV1 used by it2.newjoin, INV2 by it2.contact, INV3 open, INV4 expired unused, INV5 by it2.openjoin
    w.invitations[4]["community"] = c2

    def join(user: str, comm: str, status: str, days_ago: float, *, invitation: str | None,
             outcome: str = "VERIFIED", signal: str = "INSIDE", decision: str | None = None,
             decided_after_h: float = 20.0, refused: bool = False) -> dict[str, Any]:  # fmt: skip
        req = REF_DATE - timedelta(days=days_ago)
        rec = {
            "user": user,
            "community": comm,
            "status": status,
            "requested_at": req,
            "decided_at": req + timedelta(hours=decided_after_h)
            if status not in ("PENDING", "AWAITING_INFORMATION")
            else None,
            "locality": {
                "method": "GEOFENCE_INVITATION",
                "outcome": outcome,
                "geofence_signal": signal,
                "invitation": invitation,
                "permission_refused": refused,
                "checked_at": req - timedelta(minutes=2),
            },
        }
        w.join_requests.append(rec)
        if decision:
            w.membership_decisions.append(
                {
                    "membership": f"{user}:{comm}",
                    "decided_by": w.moderator(comm).alias,
                    "kind": decision,
                    "reason": {
                        "APPROVED": "Invitation and location check match this block.",
                        "REJECTED": "The location check did not match this block.",
                        "INFO_REQUESTED": "Please tell us which lane you live on (no house number).",
                    }[decision],
                    "decided_at": req
                    + timedelta(hours=decided_after_h if decision != "INFO_REQUESTED" else 6),
                }
            )
        return rec

    join("it2.contact", c1, "PENDING", 1.0, invitation="INV2")
    join("it2.awaiting", c1, "AWAITING_INFORMATION", 3.0, invitation=None, outcome="INCONCLUSIVE",
         signal="NEAR_BOUNDARY", decision="INFO_REQUESTED")  # fmt: skip
    join("it2.rejected", c1, "REJECTED", 9.0, invitation=None, outcome="CONFLICTING", signal="OUTSIDE",
         decision="REJECTED")  # fmt: skip
    join("it2.newjoin", c1, "APPROVED", 18.0, invitation="INV1", decision="APPROVED")
    join(
        "it2.openjoin", c2, "APPROVED", 13.0, invitation="INV5", decided_after_h=0.01
    )  # OPEN: automatic
    for u in ("it2.newjoin", "it2.openjoin"):
        w.users[u].verification = "COMMUNITY_VERIFIED"  # approval raises the level (UC-A4)
        w.users[u].joined = False  # their membership is the join request above
    _ui_case(
        w,
        "UI-M01",
        "Join request waiting for a moderator (with a used invitation)",
        "W11",
        user="it2.contact",
    )
    _ui_case(
        w,
        "UI-M02",
        "Join request: moderator asked for more information",
        "W10, W11",
        user="it2.awaiting",
    )
    _ui_case(
        w, "UI-M03", "Join request rejected (location CONFLICTING)", "W10", user="it2.rejected"
    )
    _ui_case(
        w,
        "UI-M04",
        "Joined OPEN community automatically after a VERIFIED check",
        "W9",
        user="it2.openjoin",
    )
    _ui_case(
        w, "UI-M05", "Open invitation INV3 and expired invitation INV4", "invite", user="cast.L3"
    )

    # ---------------------------------------------------------------- listings
    cast_item(w, "it2.lender.r1", "it2.lender", "Wedding Jewellery Set", 90000, RESTRICTED_CATEGORY)
    for k, (title, value, cat, status) in enumerate(
        [
            ("Sewing Machine", 12000, "appliances", "DRAFT"),
            ("Microwave Oven", 11000, "appliances", "PENDING_REVIEW"),
            ("Electric Heater", 6000, "appliances", "PAUSED"),
            ("Cricket Kit", 7000, "sports", "EXPIRED"),
            ("Old Television", 9000, "electronics", "REMOVED"),
        ],
        start=1,
    ):
        it = cast_item(w, f"it2.lender.s{k}", "it2.lender", title, value, cat)
        w.items[f"it2.lender.s{k}"].status = status
        if status == "DRAFT":
            w.items[f"it2.lender.s{k}"].description = ""
            w.items[f"it2.lender.s{k}"].condition = ""
        del it
    _ui_case(
        w, "UI-L01", "Listings in every status and one restricted item", "W22", user="it2.lender"
    )

    # ---------------------------------------------------------------- loans in progress
    lender, it_ = "it2.lender", "it2.lender.i"
    t = _loan(w, "it2.b1", lender, f"{it_}1", 6, stop_at="assessment_generated")
    _ui_case(w, "UI-B01", "Request waiting for the lender", "W1", txn=t.alias)
    t = _loan(w, "it2.b2", lender, f"{it_}2", 9, counter="open")
    _ui_case(w, "UI-B02", "Counter-offer waiting for the borrower", "W14", txn=t.alias)
    t = _loan(
        w,
        "it2.b3",
        lender,
        f"{it_}11",
        7,
        hold="high_value_low_confidence",
        stop_at="held_for_review",
    )
    _ui_case(w, "UI-B03", "High-value request held for a moderator", "W6, W7", txn=t.alias)
    t = _loan(w, "it2.b4", lender, f"{it_}4", 10, lead_h=40, stop_at="request_accepted")
    _ui_case(w, "UI-B04", "Accepted, handover not yet done", "W3", txn=t.alias)
    t = _loan(
        w, "it2.b5", lender, f"{it_}5", 30, lead_h=12, duration_days=4, stop_at="handover_confirmed"
    )
    _ui_case(w, "UI-B05", "Item out with the borrower, due in the future", "W17", txn=t.alias)
    t = _loan(w, "it2.b6", lender, f"{it_}6", 72, lead_h=12, duration_days=5, extension="pending")
    _ui_case(w, "UI-B06", "Extension waiting for the lender", "W13", txn=t.alias)
    t = _loan(w, "it2.b7", lender, f"{it_}7", 5 * 24, lead_h=12, duration_days=3, late_days=6.0)
    _ui_case(w, "UI-B07", "Overdue: both return reminders sent, not yet escalated", "W4, notifications",
             txn=t.alias)  # fmt: skip
    t = _loan(
        w,
        "it2.b8",
        lender,
        f"{it_}8",
        4 * 24,
        lead_h=12,
        duration_days=3,
        stop_at="return_initiated",
    )
    _ui_case(w, "UI-B08", "Return started, lender's checklist pending", "W4", txn=t.alias)

    # finished loans with each counter-offer and extension outcome, so every tier has them
    for b, item, days, kw in (
        ("it2.b5", "3", 40, {"counter": "accepted"}),
        ("it2.b6", "3", 30, {"counter": "declined"}),
        ("it2.b7", "3", 20, {"extension": "approved", "duration_days": 4}),
        ("it2.b8", "12", 32, {"extension": "declined", "duration_days": 4}),
    ):
        _loan(w, b, lender, f"{it_}{item}", days * 24, lead_h=30, **kw)
    _ui_case(w, "UI-B09", "Finished loans after a counter-offer and after an extension", "W13, W14",
             user="it2.lender")  # fmt: skip

    # ---------------------------------------------------------------- cases
    # a dispute waiting for a party's information, and one with both statements
    d1 = _loan(w, "it2.b1", lender, f"{it_}9", 6 * 24, lead_h=12, duration_days=2,
               dispute=DisputePlan(reason="DAMAGE", stage="RETURN_INITIATED", resolve_after_days=None))  # fmt: skip
    d2 = _loan(w, "it2.b2", lender, f"{it_}10", 7 * 24, lead_h=12, duration_days=2,
               dispute=DisputePlan(reason="CONDITION_MISMATCH", stage="RETURN_INITIATED", resolve_after_days=None))  # fmt: skip
    c_d1, c_d2 = _case_of(w, d1), _case_of(w, d2)
    if c_d1:
        asked = c_d1["opened_at"] + timedelta(hours=5)
        c_d1["status"] = "AWAITING_INFORMATION"
        c_d1["info_deadline"] = asked + timedelta(hours=72)
        w.statements.append(
            _stmt(rng, c_d1, d1.plan.lender, "LENDER", c_d1["opened_at"] + timedelta(hours=1))
        )
        _ui_case(w, "UI-C01", "Moderator asked the borrower for information", "W18", txn=d1.alias)
    if c_d2:
        for who, role, h in ((d2.plan.lender, "LENDER", 2), (d2.plan.borrower, "BORROWER", 9)):
            w.statements.append(_stmt(rng, c_d2, who, role, c_d2["opened_at"] + timedelta(hours=h)))
        _ui_case(w, "UI-C02", "Dispute with both parties' statements", "W7", txn=d2.alias)

    # appeals: waiting, upheld, overturned (sequence (h), C08 to C10)
    admin = next(u.alias for u in w.users.values() if u.is_admin)
    for n, (b, item, result) in enumerate(
        [
            ("it2.b3", f"{it_}12", None),
            ("it2.b4", f"{it_}13", "APPEAL_UPHELD"),
            ("it2.b5", f"{it_}14", "APPEAL_OVERTURNED"),
        ],
        start=1,
    ):
        tx = _loan(w, b, lender, item, (24 - 4 * n) * 24, lead_h=12, duration_days=2,
                   dispute=DisputePlan(reason="DAMAGE", stage="RETURN_INITIATED", resolve_after_days=2.0,
                                       fault="borrower"))  # fmt: skip
        case = _case_of(w, tx)
        first = next((d for d in w.decisions if case and d["case"] == case["alias"]), None)
        if case is None or first is None:
            continue
        t_ap = first["decided_at"] + timedelta(days=2)
        # APPEALED keeps closed_at (case_closed_ck: only OPEN and AWAITING_INFORMATION are open)
        case["status"], case["assigned_to"] = "APPEALED", admin
        w.statements.append(
            {
                "case": case["alias"],
                "author": b,
                "role": "BORROWER",
                "text": texts.appeal_reason(rng),
                "at": t_ap,
            }
        )
        if result is None:
            _ui_case(
                w, "UI-C03", "Appeal waiting for a second decision (an admin)", "W20", txn=tx.alias
            )
            continue
        t_dec = t_ap + timedelta(days=1)
        dec = w.decide(
            case,
            result,
            t_dec,
            "Second review of the evidence."
            if result == "APPEAL_UPHELD"
            else "The handover photos show the damage was already there; finding overturned.",
            reverses=first if result == "APPEAL_OVERTURNED" else None,
            status="DECIDED" if result == "APPEAL_UPHELD" else "REVERSED",
            decided_by=admin,
        )
        if result == "APPEAL_OVERTURNED":  # the first decision's outcomes go back for re-evaluation
            for o in w.outcomes:
                if o["txn"] == tx.alias and o["status"] == "VALID":
                    o["status"], o["flagged_by"] = "FLAGGED_FOR_REEVALUATION", dec["alias"]
        _ui_case(w, f"UI-C0{3 + n - 1}", f"Appeal decided: {result}", "W20", txn=tx.alias)


def _case_of(w: World, txn: Txn) -> dict[str, Any] | None:
    return next((c for c in w.cases if c["txn"] == txn.alias), None)


def _stmt(rng: Any, case: dict[str, Any], who: str, role: str, at: Any) -> dict[str, Any]:
    return {
        "case": case["alias"],
        "author": who,
        "role": role,
        "text": texts.case_statement(rng, role),
        "at": at,
    }


# ----------------------------------------------------------------------------- notifications
NOTIFY_WINDOW_DAYS = 21  # only the last three weeks: an inbox, not an archive
READ_AFTER = timedelta(days=2)  # older ones are marked read


def derive_notifications(w: World) -> list[dict[str, Any]]:
    """The in-app notifications the services write as these events happen (notify(), ADR-0013),
    with the same types, payloads and dedupe keys as `develop`: lifecycle `_tell`, the scheduler's
    reminders, case and dispute routing, membership requests and appeals. Nothing here is a
    lifecycle event; the payload carries ids and titles only, never a location (NFR-PR-01)."""
    since = REF_DATE - timedelta(days=NOTIFY_WINDOW_DAYS)
    rows: dict[tuple[str, str], dict[str, Any]] = {}

    def tell(user: str, type_: str, key: str, at: Any, payload: dict[str, Any]) -> None:
        if at < since or at > REF_DATE or (user, key) in rows:
            return
        rows[(user, key)] = {
            "id": uid("notification", f"{user}:{key}"),
            "user_id": uid("user", user),
            "type": type_,
            "payload": payload,
            "dedupe_key": key,
            "created_at": at,
            "read_at": at + timedelta(hours=3) if REF_DATE - at > READ_AFTER else None,
        }

    case_of = {c["txn"]: c for c in w.cases}
    for t in w.txns.values():
        p, tid = t.plan, uid("txn", t.alias)
        base = {"transaction_id": tid, "item_title": w.items[p.item].title}
        for e in t.events:
            et, at, pl = e["type"], e["t"], e["payload"]
            if et in ("assessment_generated", "hold_cleared") and e["new"] == "ASSESSED":
                tell(p.lender, "request_received", f"{tid}:request_received", at, base)
            elif et == "request_accepted":
                tell(p.borrower, "request_accepted", f"{tid}:request_accepted", at, base)
            elif et == "request_declined":
                tell(p.borrower, "request_declined", f"{tid}:request_declined", at, base)
            elif et == "counter_offered":
                tell(p.borrower, "counter_offered", f"{tid}:counter_offered", at,
                     {**base, "proposed_period": pl["proposed_period"]})  # fmt: skip
            elif et in ("counter_accepted", "counter_declined"):
                tell(p.lender, et, f"{tid}:{et}", at, base)
            elif et == "extension_requested":
                key = f"{tid}:extension_requested:{pl['new_due']}"
                tell(p.lender, "extension_requested", key, at, {**base, "new_due": pl["new_due"]})
            elif et in ("extension_approved", "extension_declined"):
                key = f"{tid}:extension_decided:{pl['new_due']}"
                tell(p.borrower, "extension_decided", key, at,
                     {**base, "approved": et == "extension_approved", "new_due": pl["new_due"]})  # fmt: skip
            elif et == "reminder_sent" and pl.get("kind") == "return_due":
                key = f"{tid}:return_reminder:{pl['due']}:{pl['n']}"
                payload = {**base, "due": pl["due"], "n": pl["n"]}
                tell(p.borrower, "return_reminder", key, at, payload)
                if pl["n"] == 2:
                    tell(p.lender, "return_due_today", key, at, payload)
            elif et == "reminder_sent" and pl.get("kind") == "handover":
                for u in (p.borrower, p.lender):
                    tell(u, "handover_reminder", f"{tid}:handover_reminder", at, base)
            elif et in ("dispute_opened", "held_for_review"):
                c = case_of.get(t.alias)
                if c:
                    cid = uid("case", c["alias"])
                    tell(
                        c["assigned_to"],
                        "case_opened",
                        f"{cid}:opened",
                        at,
                        {"case_id": cid, **base},
                    )
                    if et == "dispute_opened":
                        other = p.lender if e["actor"] == p.borrower else p.borrower
                        tell(
                            other, "dispute_opened", f"{cid}:dispute", at, {"case_id": cid, **base}
                        )
    for j in w.join_requests:
        mid = uid("membership", f"{j['user']}:{j['community']}")
        payload = {"membership_id": mid, "community": w.communities[j["community"]]["name"]}
        if j["status"] == "APPROVED" and j["community"] in w.open_policy:
            tell(
                w.moderator(j["community"]).alias,
                "member_joined",
                f"{mid}:joined",
                j["requested_at"],
                payload,
            )
        else:
            tell(
                w.moderator(j["community"]).alias,
                "membership_request",
                f"{mid}:request",
                j["requested_at"],
                payload,
            )
    for s in w.statements:  # an appeal is the party's statement on an APPEALED case
        c = next(c for c in w.cases if c["alias"] == s["case"])
        if (
            c["status"] in ("APPEALED", "DECIDED", "REVERSED")
            and c["assigned_to"] != w.moderator(w.items[w.txns[c["txn"]].plan.item].community).alias
        ):
            cid = uid("case", c["alias"])
            tell(c["assigned_to"], "appeal_to_decide", f"{cid}:appeal", s["at"], {"case_id": cid})
    return sorted(rows.values(), key=lambda r: (r["created_at"], r["id"]))
