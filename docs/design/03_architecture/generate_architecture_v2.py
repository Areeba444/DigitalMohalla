"""Generates the iteration 2 architecture diagrams (DA-10, Student 1).

    python generate_architecture_v2.py   ->  component_diagram.drawio, layer_diagram.drawio

Same notation and helpers as iteration 1 (../03_architecture/generate_architecture.py). Iteration 2 adds
Module 4 Search & Discovery (supervisor's request), builds Module 7 in-app notifications and the scheduler, and shows
the iteration 2 owners: S1 Fatima, S2 Areeba, S3 Minahil. New components carry a green border.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
from drawio import Diagram, EDGE_BASE  # noqa: E402

OWNER = {"S1": ("#E3EEF9", "#1F4E79"), "S2": ("#FDEBDD", "#8A4B12"), "S3": ("#EEE5F6", "#5B2C83"),
         "ALL": ("#F2F2F2", "#4D4D4D"), "OFF": ("#F7F7F7", "#9A9A9A")}

MODULE = ("rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacingLeft=8;spacingTop=4;fontSize=12;"
          "container=1;collapsible=0;recursiveResize=0;")
SUB = "rounded=0;whiteSpace=wrap;html=1;fontSize=10.5;verticalAlign=middle;align=center;spacing=3;"
BALL = "ellipse;html=1;fillColor=#FFFFFF;strokeColor=#2B3A4A;strokeWidth=1.5;"
ICON = "shape=component;html=1;jettyWidth=6;jettyHeight=3;fillColor=#FFFFFF;strokeColor=#555555;"
STICK = EDGE_BASE + "endArrow=none;strokeColor=#2B3A4A;strokeWidth=1.5;"
USE = EDGE_BASE + "endArrow=open;endFill=0;dashed=1;dashPattern=6 3;strokeColor=#46535F;strokeWidth=1.3;"


def component(d, cid, title, x, y, w, h, owner="S1", sub=False, parent=None, stereo="component"):
    fill, ink = OWNER[owner]
    if sub:
        label = f"<b>{title}</b>"
        node = d.node(label, x, y, w, h, SUB + f"fillColor={fill};strokeColor={ink};fontColor=#1D1D1D;", id=cid,
                      parent=parent)
    else:
        label = f"<span style='font-size:10px;color:{ink}'>&#171;{stereo}&#187;</span><br><b>{title}</b>"
        node = d.node(label, x, y, w, h, MODULE + f"fillColor={fill};strokeColor={ink};fontColor=#1D1D1D;", id=cid,
                      parent=parent)
        d.mark_container(node)
    d.node("", x + w - 24, y + 6, 16, 14, ICON, parent=node, check=False)
    return node


def ball(d, owner_cell, name, cx, cy, side, label, label_pos, parent_pt=None):
    """Provided interface: ball at (cx, cy) attached to owner_cell on `side` (T, B, L, R)."""
    b = d.node("", cx - 8, cy - 8, 16, 16, BALL, id=f"i_{name}")
    ob = d.box(owner_cell)
    if side == "T":
        pt = (cx, ob[1])
    elif side == "B":
        pt = (cx, ob[3])
    elif side == "L":
        pt = (ob[0], cy)
    else:
        pt = (ob[2], cy)
    d.edge(None, b, "", style=STICK, src_pt=pt, entry={"T": (0.5, 1), "B": (0.5, 0), "L": (1, 0.5), "R": (0, 0.5)}[side])
    lx, ly, lw, align = label_pos
    d.text(label, lx, ly, lw, 18, size=10.5, align=align, id=f"lbl_{name}")
    return b


def uses(d, src_pt, ball_id, entry, points=()):
    d.edge(None, ball_id, "", style=USE, src_pt=src_pt, entry=entry, points=list(points))


# =============================================================================== component diagram
def component_diagram() -> Diagram:
    """v3.0 (2026-12-03): one cohesive responsibility per component, named for what it does (no "Module" names).

    The iteration 2 parts are regrouped so each component holds one concern: listings, scheduling and file storage
    leave the borrowing lifecycle and moderation, and become components of their own. Every dependency goes to a
    provided interface (ball); the engine depends on nothing, so trust logic stays testable on its own.
    """
    d = Diagram("Component diagram, iteration 2 (DA-10)", 2400, 1440)
    d.text("<b>Digital Mohalla &#8212; Component diagram, iteration 2</b> (UML 2.5; DA-10, v3.0)", 40, 12, 1900, 24,
           size=16, check=False)
    d.text("Each component has one responsibility and is reached only through the interfaces it provides. "
           "Ball = provided interface; dashed arrow = required interface (dependency). Fill colour = owner in iteration "
           "2. Operations of every interface: Architecture_Design_v2.md section 3.", 40, 36, 2000, 20, size=11,
           color="#4A5560", check=False)
    DEP = USE + "jumpStyle=arc;jumpSize=10;"

    def comp(cid, title, purpose, x, y, w, h, owner, parts=(), cols=1, parent="backend", stereo="component"):
        label = (f"{title}<br><span style='font-weight:normal;font-size:10px'>{purpose}</span>" if purpose else title)
        node = component(d, cid, label, x, y, w, h, owner=owner, parent=parent, stereo=stereo)
        pw = (w - 30 - 10 * (cols - 1)) / cols
        for k, (pname, powner) in enumerate(parts):
            r, c = divmod(k, cols)
            component(d, f"{cid}_{k}", pname, x + 15 + c * (pw + 10), y + 78 + r * 44, pw, 34, owner=powner,
                      sub=True, parent=node)
        return node

    def dep(src_pt, name, entry, points=()):
        d.edge(None, f"i_{name}", "", style=DEP, src_pt=src_pt, entry=entry, points=list(points))

    T, B, L, R = (0.5, 0), (0.5, 1), (0, 0.5), (1, 0.5)

    # ---------------- clients and external nodes
    component(d, "app", "Mobile app (Expo / React Native)<br><span style='font-weight:normal;font-size:10px'>residents, "
              "lenders, moderators, admins</span>", 800, 72, 350, 60, owner="S2")
    component(d, "cron", "GitHub Actions schedule<br><span style='font-weight:normal;font-size:10px'>calls the job "
              "endpoint every 15 min (ADR-0012)</span>", 1450, 72, 330, 60, owner="OFF", stereo="external")
    sysb = d.node("<span style='font-size:10px'>&#171;subsystem&#187;</span> <b>Digital Mohalla backend</b> "
                  "<span style='font-size:10.5px'>(one FastAPI service on Render, ADR-0011)</span>", 40, 180, 2320, 1040,
                  "rounded=0;html=1;whiteSpace=wrap;verticalAlign=top;align=left;spacingLeft=10;spacingTop=4;fontSize=12;"
                  "fillColor=#FCFCFD;strokeColor=#6B7B8C;container=1;collapsible=0;", id="backend")
    d.mark_container(sysb, pass_through=True)

    api = comp("api", "REST API  /api/v1", "the only entry point: authentication, authorisation, validation, privacy "
               "filter (NFR-PR-01), error mapping", 120, 240, 2160, 70, "ALL")

    # ---------------- row 1: components the API calls
    Y1, H1, W = 400, 290, 310
    comp("acc", "Account &amp; Membership", "who a user is and which community they belong to", 120, Y1, W, H1, "S1",
         [("AuthService", "S1"), ("MembershipService", "S1"), ("LocalityVerifier", "S1"), ("InvitationService", "S1")])
    comp("bor", "Borrowing Lifecycle", "request to return, as an append-only event log", 490, Y1, W, H1, "S1",
         [("BorrowingService", "S1"), ("TransitionValidator", "S1"), ("EventStore &amp; Replay", "S1"),
          ("BookingGuard", "S1"), ("OutcomePublisher", "S1")])
    comp("sch", "Scheduler", "runs time-based jobs once each: expiry, no-show, reminders, overdue", 860, Y1, W, H1,
         "S1", [("JobRunner", "S1")])
    comp("mod", "Moderation", "cases, decisions, appeals and the audit trail", 1230, Y1, W, H1, "S3",
         [("CaseService", "S3"), ("DecisionService", "S3"), ("AppealService", "S3"), ("ReversalService", "S3"),
          ("AuditLogService", "S3")])
    comp("lst", "Listing", "items offered for borrowing: create, edit, publish, expire", 1600, Y1, W, H1, "S1",
         [("ListingService", "S1")])
    comp("sea", "Search &amp; Discovery", "finds items by keyword and meaning, ranked with lender evidence", 1970, Y1,
         W, H1, "S2", [("SearchService", "S1"), ("EmbeddingProvider", "S2"), ("HybridRanker", "S2"),
                       ("EmbeddingJob", "S2"), ("SearchLogger", "S3")])

    # ---------------- row 2: components used by other components
    Y2, H2 = 890, 250
    comp("ntf", "Notification", "in-app messages, once per key (ADR-0013)", 120, Y2, W, H2, "S2",
         [("NotificationService", "S2")])
    comp("tru", "Trust &amp; Reputation (assurance engine)", "evidence about a borrower or lender, never a single "
         "score; depends on no other component", 490, Y2, 680, H2, "S2",
         [("AssuranceFacade", "S2"), ("BetaPosteriorEstimator", "S2"), ("IndirectTrust", "S1"),
          ("ManipulationDetector", "S2"), ("DecisionPolicy &amp; Explanation", "S2"), ("PopulationBaseline", "S2"),
          ("ReviewService", "S2"), ("LenderEvidence", "S2"), ("ConfigLoader", "S2")], cols=3)
    comp("eva", "Evaluation", "scenarios and offline measurement, run in CI", 1230, Y2, W, H2, "S3",
         [("ScenarioSuite", "S3"), ("EvaluationHarness", "S3"), ("SearchEvaluation", "S3")])
    comp("fil", "File Storage", "photos and documents behind a storage port (ADR-0014)", 1600, Y2, W, H2, "S3",
         [("AttachmentService", "S3")])
    for k, name in enumerate(("Community Events", "Forum &amp; Chatbot", "Vendors")):
        component(d, f"later{k}", f"{name}<br><span style='font-weight:normal;font-size:10px'>planned, iteration 3"
                  "</span>", 1970, Y2 + k * 86, W, 70, owner="OFF", sub=True, parent=sysb)

    # ---------------- provided interfaces (balls)
    ball(d, api, "IRestApi", 1200, 212, "T", "IRestApi (JSON over HTTPS)", (1212, 190, 200, "left"))
    for owner, name, x in (("acc", "IAuth", 200), ("acc", "IMembership", 350), ("bor", "IBorrowingCommands", 645),
                           ("sch", "IJobTrigger", 1015), ("mod", "IModeration", 1310), ("mod", "IAudit", 1460),
                           ("lst", "IListings", 1755)):
        ball(d, owner, name, x, Y1 - 28, "T", name, (x + 10, Y1 - 50, 8 * len(name), "left"))
    ball(d, "sea", "ISearch", 2318, 450, "R", "ISearch", (2322, 424, 38, "left"))
    ball(d, "acc", "ILocality", 460, 600, "R", "ILocality", (432, 610, 56, "center"))
    ball(d, "bor", "ILifecycleCommands", 830, 600, "R", "ILifecycle-<br>Commands", (800, 556, 60, "center"))
    ball(d, "ntf", "INotify", 275, Y2 - 28, "T", "INotify", (205, Y2 - 50, 62, "right"))
    for name, x in (("IOutcomeSink", 560), ("IReviews", 760), ("ILenderEvidence", 930), ("IAssess", 1100)):
        ball(d, "tru", name, x, Y2 - 28, "T", name, (x + 10, Y2 - 50, 8 * len(name), "left"))
    ball(d, "fil", "IAttachment", 1755, Y2 - 28, "T", "IAttachment", (1767, Y2 - 50, 90, "left"))

    # ---------------- dependencies
    dep((975, 132), "IRestApi", L, [(975, 212)])
    dep((1615, 132), "IRestApi", R, [(1615, 212)])
    for name, x in (("IAuth", 200), ("IMembership", 350), ("IBorrowingCommands", 645), ("IJobTrigger", 1015),
                    ("IModeration", 1310), ("IAudit", 1460), ("IListings", 1755)):
        dep((x, 310), name, T)
    dep((2280, 275), "ISearch", T, [(2318, 275)])
    dep((1200, 310), "IReviews", T, [(1200, 770), (760, 770)])                     # API -> reviews
    dep((520, Y1), "IMembership", R, [(520, 372)])                                 # lifecycle -> membership
    dep((490, 600), "ILocality", R)
    dep((860, 600), "ILifecycleCommands", R)                                       # scheduler -> lifecycle
    dep((1250, Y1 + H1), "ILifecycleCommands", B, [(1250, 730), (830, 730)])       # moderation -> lifecycle
    dep((275, Y1 + H1), "INotify", T)                                              # account -> notify
    dep((510, Y1 + H1), "INotify", R, [(510, Y2 - 28)])                            # lifecycle -> notify
    dep((1290, Y1 + H1), "INotify", (0.15, 0.15), [(1290, 750), (290, 750), (290, 845)])  # moderation -> notify
    dep((560, Y1 + H1), "IOutcomeSink", T)                                         # lifecycle -> engine
    dep((780, Y1 + H1), "IAssess", T, [(780, 810), (1100, 810)])
    dep((1250, Y2), "IAssess", R, [(1250, Y2 - 28)])                               # evaluation -> engine
    dep((2000, Y1 + H1), "ILenderEvidence", T, [(2000, 830), (930, 830)])          # search -> engine
    dep((1990, Y1), "IListings", R, [(1990, 372)])                                 # search -> listings
    dep((1540, 1000), "ISearch", B, [(1570, 1000), (1570, 1185), (2318, 1185)])    # evaluation -> search
    dep((1755, Y1 + H1), "IAttachment", T)                                         # listing -> files
    dep((1520, Y1 + H1), "IAttachment", L, [(1520, 862)])                          # moderation -> files

    # ---------------- external data stores
    db = component(d, "db", "PostgreSQL 16 on Neon<br><span style='font-weight:normal;font-size:10px'>schema dm v2.4; "
                   "btree_gist, vector, pg_trgm</span>", 900, 1300, 480, 64, owner="ALL", stereo="external")
    d.edge(None, db, "&#171;use&#187; SQL", style=USE, src_pt=(1140, 1220), entry=(0.5, 0), label_dx=40)
    st = component(d, "store", "Object storage<br><span style='font-weight:normal;font-size:10px'>photo files"
                   "</span>", 1550, 1300, 410, 64, owner="OFF", stereo="external")
    d.edge(None, st, "&#171;use&#187;", style=USE, src_pt=(1755, Y2 + H2), entry=(0.5, 0), label_dx=30,
           label_x=0.6)
    d.node("", 40, 1250, 820, 120, "rounded=0;html=1;fillColor=#FFFFFF;strokeColor=#B0BAC4;", check=False)
    leg = ("<b>Legend</b><br>&#171;component&#187; box = a replaceable part with one responsibility; small boxes "
           "inside = its internal classes.<br>&#9675;&#8212; provided interface &nbsp;&nbsp; - - -&gt; required "
           "interface (the arrow points at the interface used).<br>"
           "<span style='background:#E3EEF9'>&nbsp;S1 Fatima&nbsp;</span> "
           "<span style='background:#FDEBDD'>&nbsp;S2 Areeba&nbsp;</span> "
           "<span style='background:#EEE5F6'>&nbsp;S3 Minahil&nbsp;</span> "
           "<span style='background:#F2F2F2'>&nbsp;shared&nbsp;</span> "
           "<span style='background:#F7F7F7;color:#999'>&nbsp;external or planned&nbsp;</span><br>"
           "Low coupling: a component is used only through the interfaces it provides; the engine depends on no other "
           "component; Search reads trust only through ILenderEvidence, so it never shows a single number (FR-S-04).")
    d.text(leg, 50, 1256, 800, 110, size=10.5, check=False)
    return d


# =============================================================================== layer diagram
def layer_diagram() -> Diagram:
    d = Diagram("Layer diagram, iteration 2 (DA-10)", 1700, 1030)
    d.text("<b>Digital Mohalla &#8212; Layer diagram, iteration 2</b> (UML package diagram; DA-10, v2.0)", 40, 12, 1300, 24,
           size=16, check=False)
    d.text("Same layer rules as iteration 1: each upper layer uses only the layer below it; the domain layer has no I/O; "
           "infrastructure implements the ports declared in the application layer. Iteration 2 adds, in green, the "
           "search, membership, notification and scheduler parts.", 40, 36, 1600, 20, size=11, color="#4A5560", check=False)
    G = "<span style='color:#0A7A36'><b>+</b></span> "
    layers = [
        ("Presentation", "#EEE5F6", "#5B2C83",
         [("Resident and lender screens", "W1&#8211;W5 plus " + G + "W8&#8211;W10, W12&#8211;W17, W22&#8211;W24 (join, "
           "notifications, extension, counter-offer, review, my evidence, photos, listing, search, item details)", "S2"),
          ("Moderator and admin screens", "W6, W7 plus " + G + "W11 membership queue, W18&#8211;W21 responses, possession, "
           "appeal, audit log", "S3")], "One Expo app for every role (Areeba leads the app in iteration 2)."),
        ("API / interface", "#F2F2F2", "#4D4D4D",
         [("REST endpoints /api/v1", "Architecture_Design_v2.md section 4; " + G + "membership, listings, search, "
           "notifications, reviews, jobs", "ALL"),
          ("Auth &amp; authorisation", "role and community scope; " + G + "job-trigger token", "S1"),
          ("Validation &amp; error mapping", "422, 403, 409 (invalid transition, dates taken, counter-offer open)", "S1"),
          ("Privacy filter", "no address, coordinates or CNIC; " + G + "locality fix never logged", "S1")], ""),
        ("Application (use-case services)", "#E3EEF9", "#1F4E79",
         [("BorrowingService, ListingService, JobRunner (M3)", "B1, B5&#8211;B8, B12, B13", "S1"),
          (G + "MembershipService, LocalityVerifier (M1)", "A1, A3, A4", "S1"),
          (G + "SearchService (M4)", "B3: retrieval (S1); embedding, ranking (S2); logging (S3)", "S1"),
          ("CaseService, DecisionService, " + G + "AppealService, ReversalService (M9)", "D6, I4, I6", "S3"),
          (G + "NotificationService (M7), ReviewService (M5)", "G3, D1", "S2")], ""),
        ("Domain (pure logic, no I/O)", "#E2F0D9", "#2E5E1E",
         [("Lifecycle model v3", "14 states, T01&#8211;T29, I01&#8211;I08; possession exits T25a&#8211;c (ADR-0009)", "S1"),
          ("Assurance engine (M5)", "posterior per role and metric, policy, S1&#8211;S5", "S2"),
          ("Indirect trust (M5)", "bounded k-hop, noisy-OR, cap", "S1"),
          (G + "Locality rule, hybrid ranking", "A11 decision table; Algorithm 5", "S1"),
          ("EscalationCase model", "C01&#8211;C11", "S3")], ""),
        ("Infrastructure", "#FDEBDD", "#8A4B12",
         [("EventStore &amp; projections", "lifecycle_event, replay; " + G + "v3 triggers", "S1"),
          (G + "Search store", "search_tsv, item_embedding (pgvector), search logs", "S1"),
          (G + "Notification and job tables", "notification, job_run", "S1"),
          ("ConfigLoader", "config 1.4.0, config_version", "S2"),
          (G + "Storage adapter", "object storage for photos (ADR-0014)", "S3")], ""),
        ("Platform (as built)", "#F4F6F8", "#46535F",
         [("PostgreSQL 16 on Neon", "btree_gist, " + G + "vector, pg_trgm; migrations 0001, 0002", "S1"),
          ("Render", "API Docker web service, web app static site (ADR-0011)", "S1"),
          ("GitHub Actions", "ci.yml; " + G + "scheduled job trigger every 15 min (ADR-0012)", "S1"),
          (G + "Embedding model runtime", "small sentence-embedding model in the API (ADR-0016)", "S2")], ""),
    ]
    y = 70
    band_ids = []
    for name, fill, ink, chips, note in layers:
        h = 120
        bid = d.node(f"&#171;layer&#187; <b>{name}</b>", 40, y, 1240, h,
                     f"shape=folder;tabWidth=290;tabHeight=22;tabPosition=left;html=1;whiteSpace=wrap;"
                     f"verticalAlign=top;align=left;spacingLeft=10;spacingTop=2;fontSize=12;fillColor={fill};"
                     f"strokeColor={ink};container=1;collapsible=0;", id=f"L{len(band_ids)}")
        d.mark_container(bid)
        cw = (1240 - 30 - 12 * (len(chips) - 1)) / len(chips)
        for k, (title, desc, owner) in enumerate(chips):
            f2, i2 = OWNER[owner]
            d.node(f"<b>{title}</b><br><span style='font-size:10px'>{desc}</span>", 55 + k * (cw + 12), y + 32, cw, 64,
                   f"rounded=0;whiteSpace=wrap;html=1;fontSize=11;fillColor=#FFFFFF;strokeColor={i2};", parent=bid)
        if note:
            d.text(note, 55, y + 98, 900, 18, size=10, color="#5B2C83", parent=bid, check=False)
        band_ids.append(bid)
        y += h + 26
    dep = "endArrow=open;endFill=0;dashed=1;strokeColor=#46535F;strokeWidth=1.5;fontSize=10;"
    boxes = [d.box(b) for b in band_ids]
    for upper, lower in ((0, 1), (1, 2), (2, 3), (4, 5)):
        d.edge(None, None, "&#171;use&#187;", style=EDGE_BASE + dep, src_pt=(1300, boxes[upper][3] - 50),
               tgt_pt=(1300, boxes[lower][1] + 50), label_dx=0, check=False)
    d.edge(None, None, "&#171;realize&#187;<br>ports", style=EDGE_BASE + dep.replace("strokeColor=#46535F",
           "strokeColor=#8A4B12"), src_pt=(1345, boxes[4][1] + 50), tgt_pt=(1345, boxes[2][3] - 30),
           label_dx=0, check=False)
    cc = d.node("&#171;crosscutting&#187; <b>Policies</b>", 1400, 70, 260, 866,
                "shape=folder;tabWidth=170;tabHeight=22;tabPosition=left;html=1;whiteSpace=wrap;verticalAlign=top;"
                "align=left;spacingLeft=8;spacingTop=2;fontSize=12;fillColor=#FFF8E1;strokeColor=#B26A00;"
                "container=1;collapsible=0;", id="cc")
    d.mark_container(cc)
    for k, (t, s) in enumerate([("Authorisation on every transition", "NFR-S-02; recorded in the event"),
                                ("Audit logging", "append-only, hash-chained (FR-M-05)"),
                                ("Event schema", "frozen fields; v3 adds three event types (signed)"),
                                ("Configuration", "config_version on every assessment and search"),
                                ("Location privacy", "coarse outcome only; no location in logs or payloads"),
                                ("Idempotent jobs", "job_run once per (job, due key) (NFR-R-05)"),
                                ("Synthetic data labels", "seed data and search catalogue marked synthetic")]):
        d.node(f"<b>{t}</b><br><span style='font-size:10px'>{s}</span>", 1415, 112 + k * 115, 230, 90,
               "rounded=0;whiteSpace=wrap;html=1;fontSize=11;fillColor=#FFFFFF;strokeColor=#B26A00;", parent=cc)
    d.text("UML package diagram: folder = package with stereotype &#171;layer&#187;; dashed open arrow = dependency "
           "(&#171;use&#187; downward; &#171;realize&#187; from infrastructure up to the ports it implements). Border colour "
           "= owner (purple S3, blue S1, orange S2, grey shared). Green + = new in iteration 2.",
           40, 960, 1300, 20, size=10.5, color="#4A5560", check=False)
    return d


if __name__ == "__main__":
    component_diagram().save(os.path.join(HERE, "component_diagram.drawio"))
    layer_diagram().save(os.path.join(HERE, "layer_diagram.drawio"))
