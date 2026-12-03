"""Generates high_level_architecture.drawio: the whole system on one page (DA-10, Student 1).

    python generate_high_level_architecture.py

A three-tier view for readers who have not seen the detailed diagrams: who uses the system, where each part runs,
and how the parts talk. Notation is kept to four symbols (actor, box, tier frame, arrow); the component diagram and
the layer diagram give the detail. Sources: ADR-0011 (Render and Neon), ADR-0012 (scheduled jobs), ADR-0014 (file
storage), ADR-0016 (search), Architecture_Design_v2.md.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
from drawio import Diagram, EDGE_BASE  # noqa: E402

TIER = ("rounded=1;arcSize=2;html=1;whiteSpace=wrap;dashed=1;dashPattern=8 4;verticalAlign=top;align=left;"
        "spacingLeft=10;spacingTop=6;fontSize=13;fontStyle=1;strokeColor=#6B7B8C;container=1;collapsible=0;")
BOX = "rounded=1;arcSize=6;html=1;whiteSpace=wrap;fontSize=11;strokeColor=#46535F;spacing=4;"
LAYER = BOX + "verticalAlign=top;align=left;spacingLeft=8;container=1;collapsible=0;"
ACTOR = "shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;fontSize=11;strokeColor=#1D1D1D;"
CALL = EDGE_BASE + "endArrow=block;endFill=1;strokeColor=#1D1D1D;strokeWidth=1.4;"
USES = EDGE_BASE + "endArrow=open;endFill=0;dashed=1;strokeColor=#46535F;strokeWidth=1.2;"

CLIENT, APP, CORE, DATA, EXT = "#EEE5F6", "#E3EEF9", "#E2F0D9", "#FDEBDD", "#F2F2F2"


def small(text: str) -> str:
    return f"<br><span style='font-size:10px;font-weight:normal'>{text}</span>"


def build() -> Diagram:
    d = Diagram("High-level architecture (DA-10)", 1800, 1030)
    d.text("<b>Digital Mohalla &#8212; High-level architecture</b> (three-tier client&#8211;server; DA-10, v1.0, "
           "3 December 2026)", 40, 12, 1700, 24, size=16, check=False)
    d.text("One mobile/web client, one backend service (a modular monolith) and two managed data stores. "
           "Detail: component_diagram.drawio (components and interfaces), layer_diagram.drawio (layer rules), "
           "../04_deployment/deployment_diagram.drawio (nodes).", 40, 38, 1700, 20, size=11, color="#4A5560",
           check=False)

    # ---------------------------------------------------------------- users
    actors = {}
    for k, (key, name) in enumerate((("res", "Resident<br>(borrower or lender)"), ("mod", "Moderator"),
                                     ("adm", "Admin"))):
        actors[key] = d.node(name, 85, 250 + k * 190, 36, 64, ACTOR)

    # ---------------------------------------------------------------- tiers
    for tid, x, w, name, fill in (("t_pres", 220, 340, "Presentation tier (client)", "#FBF8FD"),
                                  ("t_app", 620, 700, "Application tier (server: Render)", "#F7FAFD"),
                                  ("t_data", 1380, 380, "Data tier (managed stores)", "#FFFAF5")):
        tier = d.node(name, x, 100, w, 750, TIER + f"fillColor={fill};", id=tid)
        d.mark_container(tier, pass_through=True)

    client = d.node("<b>Digital Mohalla app</b>" + small("Expo / React Native (TypeScript)<br>Android app and web "
                    "build (static site on Render)<br>screens for residents, lenders, moderators, admins; no business "
                    "rules"), 250, 240, 280, 460, BOX + f"fillColor={CLIENT};", parent="t_pres")

    backend = d.node("<b>Digital Mohalla backend</b> &#8212; Python 3.12 / FastAPI, one Docker web service",
                     650, 150, 640, 670, LAYER + "fillColor=#FFFFFF;spacingTop=4;", id="backend", parent="t_app")
    d.mark_container(backend, pass_through=True)

    l1 = d.node("<b>API layer</b> &#8212; REST /api/v1: authentication, authorisation, validation, privacy filter "
                "(no address, coordinates or CNIC leave the server)", 680, 190, 580, 56,
                BOX + f"fillColor={APP};align=left;spacingLeft=8;", parent="backend")
    l2 = d.node("<b>Application services</b> (one responsibility each)", 680, 280, 580, 220,
                LAYER + f"fillColor={APP};", id="l2", parent="backend")
    d.mark_container(l2)
    services = ["Account &amp; Membership", "Listing", "Borrowing Lifecycle", "Search &amp; Discovery",
                "Moderation", "Notification", "Scheduler (timed jobs)", "File Storage"]
    cw = (580 - 30 - 3 * 10) / 4
    for k, s in enumerate(services):
        r, c = divmod(k, 4)
        d.node(f"<b>{s}</b>", 695 + c * (cw + 10), 320 + r * 86, cw, 66, BOX + "fillColor=#FFFFFF;", parent=l2)
    l3 = d.node("<b>Domain core</b> (pure logic, no I/O, unit-tested)", 680, 535, 580, 120,
                LAYER + f"fillColor={CORE};", id="l3", parent="backend")
    d.mark_container(l3)
    d.node("<b>Trust &amp; Reputation engine</b>" + small("recency-weighted Beta posterior, indirect trust, "
           "manipulation signals, decision policy: evidence with uncertainty, never one score"), 695, 572, 340, 70,
           BOX + "fillColor=#FFFFFF;", parent=l3)
    d.node("<b>Lifecycle rules</b>" + small("borrowing state machine; every transition validated"), 1045, 572, 200,
           70, BOX + "fillColor=#FFFFFF;", parent=l3)
    l4 = d.node("<b>Infrastructure adapters</b>", 680, 690, 580, 110, LAYER + f"fillColor={DATA};", id="l4",
                parent="backend")
    d.mark_container(l4)
    for k, (t, s) in enumerate((("Repositories &amp; event store", "SQLAlchemy 2.0, psycopg 3"),
                                ("Storage port", "photos, documents (ADR-0014)"),
                                ("Embedding model", "small sentence model, in-process (ADR-0016)"),
                                ("Engine config", "versioned; config_version stored"))):
        d.node(f"<b>{t}</b>" + small(s), 695 + k * (cw + 10), 722, cw, 66, BOX + "fillColor=#FFFFFF;", parent=l4)

    pg = d.node("<b>PostgreSQL 16 on Neon</b>" + small("schema dm: users, communities, listings, append-only "
                "lifecycle events, assessments, audit log<br>extensions: btree_gist (no double booking), pgvector "
                "(meaning search), pg_trgm (typos)"), 1410, 230, 320, 170, BOX + f"fillColor={DATA};", id="pg",
                parent="t_data")
    obj = d.node("<b>Object storage</b>" + small("photo and document files; only metadata in the database"),
                 1410, 560, 320, 90, BOX + f"fillColor={DATA};", id="obj", parent="t_data")

    gha = d.node("<b>GitHub Actions</b> (external service)" + small("CI: tests, lint, type checks on every push; "
                 "deploys main to Render and Neon; calls the job endpoint every 15 min (ADR-0012)"), 650, 900, 640, 76,
                 BOX + f"fillColor={EXT};", id="gha")

    # ---------------------------------------------------------------- flows
    for k, key in enumerate(("res", "mod", "adm")):
        d.edge(actors[key], client, "", style=CALL, exit=(1, 0.5), entry=(0, (282 + k * 190 - 240) / 460))
    d.edge(client, l1, "HTTPS &#183; JSON<br>(REST /api/v1)", style=CALL, exit=(1, 0.0435), entry=(0, 0.5),
           points=[(595, 260), (595, 218)], label_x=-0.55, label_dy=-26)
    d.edge(l1, l2, "", style=USES, exit=(0.5, 1), entry=(0.5, 0))
    d.edge(l2, l3, "", style=USES, exit=(0.5, 1), entry=(0.5, 0))
    d.edge(l2, l4, "", style=USES, exit=(0, 0.8), entry=(0, 0.4), points=[(665, 456), (665, 734)])
    d.edge(l4, pg, "SQL over TLS", style=CALL, exit=(1, 0.3), entry=(0, 0.5), points=[(1335, 723), (1335, 315)],
           label_x=0.75, label_dy=-12)
    d.edge(l4, obj, "HTTPS", style=CALL, exit=(1, 0.7), entry=(0, 0.5), points=[(1355, 767), (1355, 605)],
           label_x=0.7, label_dy=-12)
    d.edge(gha, backend, "HTTPS: job trigger (token);<br>deploy from main", style=CALL, exit=(0.5, 0),
           entry=(0.5, 1), label_dx=110)

    # ---------------------------------------------------------------- legend
    d.node("", 40, 880, 560, 130, "rounded=0;html=1;fillColor=#FFFFFF;strokeColor=#B0BAC4;", check=False)
    d.text("<b>Legend</b><br>Stick figure = user role &nbsp;&#183;&nbsp; box = software part &nbsp;&#183;&nbsp; "
           "dashed frame = tier (where it runs)<br>"
           "Solid arrow = request, labelled with its protocol (the arrow points at the part that answers)<br>"
           "Dashed arrow = dependency between layers: an upper layer uses the layer below, never the reverse<br>"
           "<b>Why this shape:</b> one deployable service and one database suit a team of three on free hosting "
           "(ADR-0011); the trust engine sits in the domain core with no I/O, so it is tested on its own and "
           "every decision is reproducible from the stored config_version.", 50, 888, 540, 120, size=10.5,
           check=False)
    return d


if __name__ == "__main__":
    build().save(os.path.join(HERE, "high_level_architecture.drawio"))
