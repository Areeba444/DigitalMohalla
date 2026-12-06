"""Deployment view of the December 2026 release (DA-17 v1.4), portrait layout, as a draw.io file.

v1.4 = v1.3 with UML artifact notation (box with document icon, not a note shape).
v1.3 = the v1.2 content (PR #90, merged as 8a75af3) redrawn upright on one A4 page, with the
supervisor's corrections of 6 December: schema v2.5, separate API / web / EAS delivery paths,
the fourth CI job, the manual scheduler run kept apart from the cron trigger, and the exact scope
of each hosted check. Times and test detail are in the report's release-evidence table.
"""
import html, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))

OBS, CONF, PEND, BLUE, INK = '#2E7D32', '#B26A00', '#7A7A7A', '#1F5FA8', '#1D1D1D'
cells = []
n = [0]


def nid():
    n[0] += 1
    return f'c{n[0]}'


def esc(t):
    return html.escape(t, quote=True)


def box(label, x, y, w, h, style, cid=None):
    cid = cid or nid()
    cells.append(f'<mxCell id="{cid}" value="{esc(label)}" style="{style}" vertex="1" parent="1">'
                 f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry" /></mxCell>')
    return cid


def stroke(status):
    col = {'o': OBS, 'c': CONF, 'p': PEND, None: '#46535F'}[status]
    dash = 'dashed=1;dashPattern=8 4;' if status == 'p' else ''
    return f'strokeColor={col};{dash}'


def node(label, x, y, w, h, status=None, cid=None):
    st = ('shape=cube;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;darkOpacity=0.04;darkOpacity2=0.08;'
          'size=12;verticalAlign=top;align=left;spacingLeft=10;spacingTop=2;fontSize=15;fillColor=#FFFFFF;strokeWidth=2;'
          + stroke(status))
    return box(label, x, y, w, h, st, cid)


def env(label, x, y, w, h, status=None, cid=None):
    st = ('rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacingLeft=8;spacingTop=2;fontSize=14;'
          'fillColor=#F7F9FB;strokeWidth=2;' + stroke(status))
    return box(label, x, y, w, h, st, cid)


def art(label, x, y, w, h, status=None, cid=None):
    """UML artifact: rectangle with the keyword and a small document icon in the top-right corner
    (a folded-corner box would be a UML comment)."""
    st = ('rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;align=left;spacingLeft=8;spacingTop=2;spacingRight=22;'
          'fontSize=13.5;fillColor=#FFFFFF;strokeWidth=1.5;' + stroke(status))
    a = box(label, x, y, w, h, st, cid)
    box("", x + w - 18, y + 6, 11, 14, 'shape=note;size=4;html=1;fillColor=#FFFFFF;strokeColor=#6A7A8A;')
    return a


def text(label, x, y, w, h, size=13.5, color=INK):
    return box(label, x, y, w, h, f'text;html=1;whiteSpace=wrap;align=left;verticalAlign=top;fontSize={size};'
                                  f'fontColor={color};spacing=2;overflow=hidden;')


def note(label, x, y, w, h, fill, line):
    return box(label, x, y, w, h, f'shape=note;size=14;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacingLeft=8;'
                                  f'spacingTop=4;fontSize=13.5;fillColor={fill};strokeColor={line};strokeWidth=1.5;')


def edge(src, tgt, label, kind='run', ex=None, ey=None, nx=None, ny=None, pts=None, lx=None, ly=None):
    if kind == 'run':
        st = f'endArrow=block;endFill=1;strokeColor={INK};strokeWidth=1.8;fontColor={INK};'
    elif kind == 'sched':
        st = f'endArrow=block;endFill=1;strokeColor={OBS};strokeWidth=2.2;fontColor={OBS};'
    elif kind == 'pend':
        st = f'endArrow=block;endFill=1;dashed=1;dashPattern=3 3;strokeColor={PEND};strokeWidth=1.8;fontColor=#555555;'
    else:  # deploy
        st = f'endArrow=open;endFill=0;dashed=1;dashPattern=8 4;strokeColor={BLUE};strokeWidth=1.8;fontColor={BLUE};'
    st += 'html=1;rounded=0;edgeStyle=orthogonalEdgeStyle;fontSize=13;labelBackgroundColor=#FFFFFF;'
    if ex is not None:
        st += f'exitX={ex};exitY={ey};exitDx=0;exitDy=0;'
    if nx is not None:
        st += f'entryX={nx};entryY={ny};entryDx=0;entryDy=0;'
    geo = '<mxGeometry relative="1" as="geometry"' + (f' x="{lx}"' if lx is not None else '') + (f' y="{ly}"' if ly is not None else '') + '>'
    if pts:
        geo += '<Array as="points">' + ''.join(f'<mxPoint x="{a}" y="{b}" />' for a, b in pts) + '</Array>'
    geo += '</mxGeometry>'
    cells.append(f'<mxCell id="{nid()}" value="{esc(label)}" style="{st}" edge="1" parent="1" source="{src}" target="{tgt}">{geo}</mxCell>')


S = "<span style='font-size:12px;color:#5A6570'>"
E = "</span>"
G = f"<span style='color:{OBS}'><b>Observed:</b></span> "
C = f"<span style='color:{CONF}'><b>Configured:</b></span> "
P = "<span style='color:#555555'><b>Pending:</b></span> "

# ---------------- title ----------------
text("<b style='font-size:22px'>Digital Mohalla &#8212; Deployment diagram, December 2026 release</b><br>"
     "<span style='font-size:15px'>UML 2.5 &#183; DA-17 v1.4, 6 December 2026 &#183; API <code>4743639</code> (tag v0.2.0-final1) &#183; "
     "web <code>815be70</code> &#183; config 1.3.8-iteration2-draft &#183; schema v2.5</span>", 20, 10, 1000, 62)

# ---------------- row A: clients ----------------
browser = node(f"{S}&#171;device&#187;{E}<br><b>Web browser [*]</b> {S}laptop or phone{E}", 20, 90, 470, 200, 'o')
b_art = art(f"{S}&#171;artifact&#187;{E}<br><b>web bundle</b> (Expo web export)<br>"
            f"{G}borrower request and lender decision screens run on web <code>10813a4</code>", 40, 148, 430, 126, 'o')

android = node(f"{S}&#171;device&#187;{E}<br><b>Android phone [*]</b> {S}residents, lenders, moderators{E}", 530, 90, 490, 200, 'p')
a_env = env(f"{S}&#171;executionEnvironment&#187;{E}<br><b>Installed build</b> (runtime 1.0.0)", 550, 148, 450, 126, 'p', cid='aenv')
text(f"JS bundle from the EAS production channel<br>{P}receipt on an installed device (TC-73)", 562, 200, 430, 66, 13)

# ---------------- row B: Render ----------------
render = node(f"{S}&#171;cloud service&#187;{E}<br><b>Render</b> {S}free plan, Singapore &#183; Blueprint render.yaml{E}", 20, 340, 1000, 385)
api = env(f"{S}&#171;executionEnvironment&#187;{E}<br><b>Web service digitalmohalla-api</b> {S}docker &#183; WEB_CONCURRENCY = 1{E}",
          40, 400, 580, 305, 'o', cid='api')
art(f"{S}&#171;artifact&#187;{E}<br><b>API image</b> (backend/Dockerfile)<br>"
    f"{S}FastAPI + Uvicorn &#183; embedding model bge-small-en-v1.5 packaged &#183; PHOTO_STORAGE = database{E}", 58, 455, 545, 92, 'o')
text("<b>Start-up:</b> alembic upgrade head &#8594; Uvicorn &#8594; GET /health", 60, 555, 545, 24)
text(f"{G}live commit <code>4743639</code> (GET /version) &#183; /health 200 &#183; signed-in smoke TC-91 passed &#183; "
     f"search mode <b>HYBRID observed</b><br>{C}512 MB limit &#183; <b>host memory unmeasured</b> (free plan hides it)", 60, 585, 545, 110)
web = env(f"{S}&#171;executionEnvironment&#187;{E}<br><b>Static site digitalmohalla-web</b>", 640, 400, 360, 305, 'o', cid='web')
art(f"{S}&#171;artifact&#187;{E}<br><b>frontend/dist</b><br>{S}npx expo export --platform web; every path to index.html{E}", 658, 455, 325, 92, 'o')
text(f"{G}live web <code>815be70</code> (PR #89, 6 Dec)<br>earlier screen check ran on <code>10813a4</code><br>"
     f"{G}signed-in check on <code>815be70</code> (team-recorded)", 660, 560, 325, 130)

# ---------------- row C: Neon and EAS ----------------
neon = node(f"{S}&#171;cloud service&#187;{E}<br><b>Neon</b> {S}AWS Singapore{E}", 20, 785, 420, 300, 'o')
db = env(f"{S}&#171;executionEnvironment&#187;{E}<br><b>PostgreSQL 16</b>", 40, 843, 380, 225, 'o', cid='db')
art(f"{S}&#171;artifact&#187;{E}<br><b>schema dm v2.5</b> &#183; migration head <code>0006</code><br>"
    f"{S}btree_gist &#183; pg_trgm &#183; pgvector (384) &#183; photo_blob, cap 300 MB{E}", 56, 895, 350, 92, 'o')
text(f"{G}head 0006 by Neon query &#183; <b>one listing JPEG</b> kept across a redeploy<br>"
     f"{P}handover and dispute photo routes", 58, 990, 350, 78)

eas = node(f"{S}&#171;cloud service&#187;{E}<br><b>Expo EAS Update</b>", 780, 785, 240, 300, 'o', cid='eas')
art(f"{S}&#171;artifact&#187;{E}<br><b>update group</b><br>{S}production &#8592; main<br>preview &#8592; develop<br>to installed builds on runtime 1.0.0 (appVersion policy){E}",
    796, 843, 210, 130, 'o')
text(f"{G}production update published<br>{P}device receipt (TC-73); new update with the hosted API address (note)", 796, 978, 212, 105, 12.5)

# ---------------- row D: GitHub ----------------
gh = node(f"{S}&#171;cloud service&#187;{E}<br><b>GitHub</b> {S}Areeba444/DigitalMohalla &#183; Actions{E}", 20, 1140, 1000, 300)
repo = env(f"{S}&#171;executionEnvironment&#187;{E}<br><b>Branch main</b>", 40, 1198, 220, 225, 'o', cid='repo')
text("merges by pull request<br>tag v0.2.0-final1 on <code>4743639</code><br>PR #89 &#8594; <code>815be70</code>", 52, 1255, 200, 100)
ci = art(f"{S}&#171;artifact&#187;{E}<br><b>ci.yml</b><br>{S}four jobs:{E}<br>Backend<br>Frontend<br>API client in sync<br><b>API image builds</b><br>"
         f"{G}run 47564157575 on <code>4743639</code>, all passed; required before a Render deploy", 280, 1198, 220, 225, 'o', cid='ci')
sch = art(f"{S}&#171;artifact&#187;{E}<br><b>scheduled-jobs.yml</b><br>"
          f"{C}cron every 15 min (nominal)<br>{G}<b>manual run</b> 47652976641<br>{P}a successful <b>scheduled</b> run",
          520, 1198, 220, 225, 'c', cid='sch')
mob = art(f"{S}&#171;artifact&#187;{E}<br><b>mobile-deploy.yml</b><br>{S}push under frontend/** to main or develop &#8594; eas update{E}<br>"
          f"{G}publication runs succeeded", 760, 1198, 240, 225, 'o', cid='mob')

# ---------------- runtime edges ----------------
edge(b_art, 'api', 'HTTPS 443 &#183; JSON /api/v1', ex=0.88, ey=1, nx=0.65, ny=0, lx=0.45)
edge('aenv', 'api', 'HTTPS 443 &#183; JSON /api/v1 &#183; bearer token', ex=0.05, ey=1, nx=0.95, ny=0, lx=-0.7)
edge('web', b_art, 'HTTPS &#183; bundle', ex=0.5, ey=0, nx=1, ny=0.75, pts=[(820, 318), (500, 318), (500, 242)])
edge('api', 'db', 'PostgreSQL over TLS &#183; 5432', ex=0.3, ey=1, nx=0.42, ny=0)
edge('eas', 'aenv', 'HTTPS &#183; update', kind='pend', ex=1, ey=0.2, nx=1, ny=0.5, pts=[(1040, 845), (1040, 211)])
edge('sch', 'api', 'POST /api/v1/internal/<br>jobs/run &#183; Bearer JOB_TOKEN<br>manual run verified', kind='sched',
     ex=0.6, ey=0, nx=0.97, ny=1, pts=[(652, 1120), (603, 1120)])
# ---------------- delivery edges ----------------
edge('repo', 'api', '', kind='deploy', ex=0, ey=0.3, nx=0, ny=0.85, pts=[(8, 1265), (8, 659)])
box(f"<span style='color:{BLUE}'>&#171;deploy&#187; checks pass &#183; backend/** &#8594; <b>4743639</b></span>", -152, 950, 320, 22, 'text;html=1;align=center;verticalAlign=middle;fontSize=13;rotation=-90;labelBackgroundColor=#FFFFFF;')
edge('repo', 'web', '&#171;deploy&#187; checks pass &#183; frontend/** &#8594; <b>815be70</b>', kind='deploy', ex=0.8, ey=0, nx=0.2, ny=1,
     pts=[(216, 1112), (500, 1112), (500, 750), (712, 750)], lx=-0.62)
edge('mob', 'eas', '&#171;eas update&#187;', kind='deploy', ex=0.5, ey=0, nx=0.55, ny=1)
edge('ci', 'repo', '', kind='deploy', ex=0, ey=0.5, nx=1, ny=0.5)

# ---------------- notes ----------------
note("<b>Rollback (runbook infra/deploy/README.md, TC-62)</b><br>"
     f"{G}an earlier commit was redeployed and then <code>4743639</code> again, checked by /health and /version only.<br>"
     f"{P}the full rollback workflow (sign-in and a request on the older API).<br>"
     "A dashboard rollback restores the target deploy's environment variables and turns auto-deploy off; a specific-commit deploy "
     "also turns it off (set back to &#8220;After CI checks pass&#8221;). <code>JOB_TOKEN</code> may be absent on a deploy older than that "
     "setting. Migrations are forward-only: check an older image against schema v2.5.",
     20, 1470, 640, 165, '#FFFDE7', '#8A8A8A')
note("<b>Android update address</b><br>The updates published so far were built before the workflow passed "
     "<code>EXPO_PUBLIC_API_URL</code> (added on 6 December, <code>b9382ec</code>); a new update must be published before TC-73.",
     680, 1470, 340, 165, '#FFF3E0', CONF)
laptop = node(f"{S}&#171;device&#187;{E}<br><b>Team laptop: local fallback</b>", 20, 1660, 1000, 115, 'c')
text("same API and web build run locally (Uvicorn, PostgreSQL 16 with pgvector, seeded synthetic data); used for the demo only if Render or Neon is unavailable",
     40, 1725, 960, 45)

# ---------------- legend ----------------
box('', 20, 1795, 1000, 112, 'rounded=0;html=1;fillColor=#FFFFFF;strokeColor=#B0BAC4;')
text(f"<b>Legend</b> &#183; 3-D box = node &#183; plain box = &#171;executionEnvironment&#187; &#183; box with document icon = &#171;artifact&#187; &#183; folded note = comment<br>"
     f"solid black = run-time path (protocol, port) &#183; dashed blue = delivery trigger &#183; <span style='color:{OBS}'><b>green</b></span> arrow = scheduler call &#183; grey dotted = pending path<br>"
     f"Border: <span style='color:{OBS}'><b>green</b></span> observed on the hosted instance or in a GitHub record &#183; "
     f"<span style='color:{CONF}'><b>amber</b></span> configured, not yet observed &#183; <b>grey dashed</b> pending &#183; dark grey = container only.<br>"
     "Secret values are never shown. Times and test detail: release-evidence table, Chapter 7.", 30, 1800, 980, 105, 13)

xml = ('<mxfile host="Electron" agent="Digital Mohalla report generator" version="24.7.17" type="device">'
       '<diagram id="deployment_dec_2026" name="Deployment, December 2026 (DA-17 v1.4)">'
       '<mxGraphModel dx="1200" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" '
       'pageScale="1" pageWidth="1060" pageHeight="1930" math="0" shadow="0">'
       '<root><mxCell id="0" /><mxCell id="1" parent="0" />' + ''.join(cells) + '</root></mxGraphModel></diagram></mxfile>')
open('deployment_diagram.drawio', 'w', encoding='utf-8', newline='\n').write(xml)
print('written', len(cells), 'cells')
