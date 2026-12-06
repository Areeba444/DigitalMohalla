import re, html, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
errs = []

def enc(t):
    """HTML label text -> drawio attribute value (escape once for XML)."""
    return html.escape(t, quote=True)

def sub(s, old, new, name):
    n = s.count(old)
    if n != 1:
        errs.append(f'{name}: {n}x {old[:80]!r}')
        return s
    return s.replace(old, new)

def set_value(s, cid, label, name):
    m = re.search(r'(<mxCell id="%s" value=")([^"]*)(")' % re.escape(cid), s)
    if not m:
        errs.append(f'{name}: no cell {cid}')
        return s
    return s[:m.start(2)] + enc(label) + s[m.end(2):]

def drop_cell(s, cid, name):
    i = s.find(f'<mxCell id="{cid}"')
    if i < 0:
        errs.append(f'{name}: no cell {cid}'); return s
    j = s.find('</mxCell>', i) + len('</mxCell>')
    # also drop leading whitespace
    k = s.rfind('\n', 0, i)
    return s[:k] + s[j:]

# ---------------- ER diagram ----------------
F = 'er_diagram.drawio'
s = open(F, encoding='utf-8').read()
s = set_value(s, 'v1', "<b>Digital Mohalla &#8212; ER diagram, schema v2.5 at migration head 0006</b> (iteration 2, DA-09 and DA-23: v2.3 plus migrations 0002&#8211;0006; checked against the migration SQL on 6 December 2026). <span style='color:#0A7A36'><b>Green +</b> = added after v2.3</span>", F)
s = set_value(s, 'v2', "30 tables, 277 columns, 60 foreign keys (23 drawn as lines; the rest are marked &#8594; table in the row). Crow's foot: || exactly one, o| zero or one, o&lt; zero or many, |&lt; one or many. Dashed line without crow's foot = logical link with no foreign key.", F)
s = set_value(s, 't_item_embedding', "<b>item_embedding</b> <span style='font-weight:normal'>&#171;ItemEmbedding&#187;</span><br><span style='font-weight:normal;font-size:9.5px;font-style:italic'><span style='color:#0A7A36'><b>+ 0004</b></span> &#183; vector(384) &#183; only where pgvector exists</span>", F)
s = s.replace('name="ER diagram v2.4 (DA-09)"', 'name="ER diagram v2.5 (DA-09)"')
# legend: replace the green line
leg = re.search(r'<mxCell id="v27" value="([^"]*)"', s)
lv = html.unescape(leg.group(1))
old_line = re.search(r"<span style='color:#0A7A36'><b>\+ green</b></span> = [^<]*", lv)
if not old_line:
    errs.append('legend green line not found')
else:
    lv = lv.replace(old_line.group(0), "<span style='color:#0A7A36'><b>+ green</b></span> = table or column added after v2.3: migrations 0002&#8211;0003 (v2.4), 0004 (item_embedding), 0006 (photo_blob); 0005 changes only the on-time check in event_validate(). ")
    lv = lv.replace("No column stores coordinates", "pgvector: only item_embedding depends on it; without the extension the table is not created and search stays keyword-only (pg_trgm). Neon provides it.<br>No column stores coordinates")
    s = s[:leg.start(1)] + enc(lv) + s[leg.end(1):]
# photo_blob table, cloned style from attachment (moderation colours)
hdr_style = 'swimlane;html=1;startSize=42;fillColor=#EDE3F5;strokeColor=#5B2C83;fontColor=#5B2C83;fontSize=11.5;swimlaneFillColor=#FFFFFF;rounded=0;childLayout=stackLayout;horizontal=1;horizontalStack=0;resizeParent=1;resizeParentMax=0;collapsible=0;marginBottom=0;whiteSpace=wrap;'
row_style = 'text;html=1;align=left;verticalAlign=middle;spacingLeft=6;fontSize=10.5;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;'
def row(key, col, typ):
    return ("<span style='display:inline-block;width:40px;color:#555;font-size:9px'><b>%s</b></span><b style='color:#0A7A36'>+</b><span style='color:#0A7A36'>%s</span> <span style='color:#8A8A8A;font-size:9.5px'>%s</span>" % (key, col, typ))
cells = []
hdr = "<b>photo_blob</b><br><span style='font-weight:normal;font-size:9.5px;font-style:italic'><span style='color:#0A7A36'><b>+ 0006</b></span> &#183; photo bytes when PHOTO_STORAGE = database; append-only; 300 MB cap</span>"
cells.append(f'<mxCell id="t_photo_blob" value="{enc(hdr)}" style="{hdr_style}" vertex="1" parent="1"><mxGeometry x="1700" y="1150" width="340" height="116" as="geometry" /></mxCell>')
for i, (k, c, t) in enumerate([('PK', 'key', 'text'), ('', 'mime', 'text'), ('', 'data', 'bytea'), ('', 'created_at', 'timestamptz')]):
    cells.append(f'<mxCell id="r_photo_blob_{c}" value="{enc(row(k, c, t))}" style="{row_style}" vertex="1" parent="t_photo_blob">\n          <mxGeometry x="0" y="{42 + 17 * i}" width="340" height="17" as="geometry" />\n        </mxCell>')
cells.append('<mxCell id="e_photo_link" value="storage_key = key (logical, no FK)" style="html=1;rounded=0;endArrow=none;startArrow=none;dashed=1;dashPattern=6 3;strokeColor=#5B2C83;fontSize=10;labelBackgroundColor=#FFFFFF;" edge="1" parent="1" source="t_attachment" target="t_photo_blob">\n          <mxGeometry relative="1" as="geometry" />\n        </mxCell>')
s = s.replace('</root>', '        ' + '\n        '.join(cells) + '\n      </root>')
open(F, 'w', encoding='utf-8', newline='\n').write(s)

# ---------------- High-level architecture ----------------
F = 'high_level_architecture.drawio'
s = open(F, encoding='utf-8').read()
s = set_value(s, '0', "<b>Digital Mohalla &#8212; High-level architecture</b> (three-tier client&#8211;server; DA-10, v1.1, 6 December 2026: photo bytes in PostgreSQL, ADR-0014 amendment)", F) if re.search(r'<mxCell id="0" value=', s) else s
m = re.search(r'<mxCell id="([^"]+)" value="([^"]*High-level architecture \(three-tier[^"]*)"', s)
if m:
    s = set_value(s, m.group(1), "Digital Mohalla &#8212; High-level architecture (three-tier client&#8211;server; DA-10, v1.1, 6 December 2026: photo bytes in PostgreSQL, ADR-0014 amendment)", F)
else:
    errs.append('HLA title not found')
s = set_value(s, 'v2', "One mobile/web client, one backend service (a modular monolith) and one managed database, which since the ADR-0014 amendment (migration 0006) also holds photo bytes. Detail: component_diagram.drawio (components and interfaces), layer_diagram.drawio (layer rules), ../04_deployment/deployment_diagram.drawio (nodes).", F)
s = set_value(s, 't_data', "Data tier (one managed database)", F)
s = set_value(s, 'v19', "<b>Storage port</b><br><span style='font-size:10px;font-weight:normal'>photos (ADR-0014, amended): database adapter, table photo_blob</span>", F)
s = set_value(s, 'v20', "<b>Embedding model</b><br><span style='font-size:10px;font-weight:normal'>bge-small-en-v1.5 in the API image; keyword fallback (ADR-0016)</span>", F)
pgv = html.unescape(re.search(r'<mxCell id="pg" value="([^"]*)"', s).group(1))
pgv2 = pgv.replace('append-only lifecycle events, assessments, audit log', 'append-only lifecycle events, assessments, audit log, photo bytes (photo_blob, 300 MB cap; then checklist-only)')
if pgv2 == pgv: errs.append('pg label unchanged')
s = set_value(s, 'pg', pgv2, F)
s = set_value(s, 'obj', "<b>No separate file store</b><br><span style='font-size:10px;font-weight:normal'>The Part A object store was dropped in December 2026: the hosted API has no lasting disk, so photos go through the storage port into PostgreSQL (migration 0006). Local development can use a disk adapter.</span>", F)
s = s.replace('<mxCell id="obj" value=', '<mxCell id="obj" value=', 1)
# make obj a dashed grey note
m = re.search(r'(<mxCell id="obj" value="[^"]*" style=")([^"]*)(")', s)
s = s[:m.start(2)] + 'rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacingLeft=8;spacingTop=4;fontSize=11;dashed=1;fillColor=#FAFAFA;strokeColor=#9A9A9A;fontColor=#555555;' + s[m.end(2):]
s = drop_cell(s, 'e30', F)
s = set_value(s, 'gha', "<b>GitHub Actions</b> (external service)<br><span style='font-size:10px;font-weight:normal'>CI on every push: backend tests, frontend tests, API-client sync, Docker image build. Render deploys main after the checks pass. scheduled-jobs.yml calls the job endpoint, nominally every 15 min (ADR-0012); it needs JOB_TOKEN and API_URL.</span>", F)
s = set_value(s, 'e31', "HTTPS: job trigger (JOB_TOKEN);<br>Render deploys main after checks", F)
open(F, 'w', encoding='utf-8', newline='\n').write(s)

# ---------------- Component diagram ----------------
F = 'component_diagram.drawio'
s = open(F, encoding='utf-8').read()
m = re.search(r'<mxCell id="([^"]+)" value="([^"]*Component diagram, iteration 2[^"]*)"', s)
if m:
    s = set_value(s, m.group(1), "<b>Digital Mohalla &#8212; Component diagram, iteration 2</b> (UML 2.5; DA-10, v3.1, 6 December 2026: photo storage through a database adapter, ADR-0014 amendment)", F)
else:
    errs.append('component title not found')
s = set_value(s, 'store', "<span style='font-size:10px;color:#5B2C83'>&#171;adapter&#187;</span><br><b>DatabasePhotoStore<br><span style='font-weight:normal;font-size:10px'>implements the storage port: re-encoded photo bytes in table photo_blob (migration 0006); 300 MB cap, then checklist-only. A local-disk adapter serves development.</span></b>", F)
m = re.search(r'(<mxCell id="store" value="[^"]*" style=")([^"]*)(")', s)
s = s[:m.start(2)] + m.group(2).replace('fillColor=#F7F7F7;strokeColor=#9A9A9A', 'fillColor=#EEE5F6;strokeColor=#5B2C83') + s[m.end(2):]
s = s.replace('<mxGeometry x="1550" y="1300" width="410" height="64" as="geometry" />', '<mxGeometry x="1550" y="1290" width="440" height="84" as="geometry" />')
dbv = html.unescape(re.search(r'<mxCell id="db" value="([^"]*)"', s).group(1))
dbv2 = dbv.replace('schema dm v2.4', 'schema dm v2.5 (migration 0006), incl. photo_blob')
if dbv2 == dbv: errs.append('db label unchanged')
s = set_value(s, 'db', dbv2, F)
s = s.replace('</root>', '        <mxCell id="e_store_db" value="SQL (photo_blob)" style="html=1;rounded=0;fontSize=10.5;labelBackgroundColor=#FFFFFF;endArrow=open;endFill=0;dashed=1;dashPattern=6 3;strokeColor=#46535F;strokeWidth=1.3;" edge="1" parent="1" source="store" target="db">\n          <mxGeometry relative="1" as="geometry" />\n        </mxCell>\n      </root>')
open(F, 'w', encoding='utf-8', newline='\n').write(s)

print('ERRORS' if errs else 'ok', errs)
