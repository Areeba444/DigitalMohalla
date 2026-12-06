import os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
errs = []

def rep(s, a, b, name):
    if s.count(a) != 1:
        errs.append(f'{name}: {s.count(a)}x {a[:70]!r}')
        return s
    return s.replace(a, b)

# ---------- SSD-I4 (page 4) ----------
F = 'ssd_diagrams.drawio'
s = open(F, encoding='utf-8').read()
i = s.find('name="SSD-I4'); j = s.find('<diagram', i + 10)
blk = s[i:j]
blk = rep(blk, 'value="state = COMPLETED; resolved outcome recorded as evidence"',
          'value="case DECIDED; loan exit by possession (ADR-0009): NO_SHOW, ACTIVE or COMPLETED; finding recorded as evidence"', F)
blk = rep(blk, '&lt;b&gt;Version:&lt;/b&gt; 1.0; &lt;b&gt;Date:&lt;/b&gt; 2026-10-11',
          '&lt;b&gt;Version:&lt;/b&gt; 1.1 (2026-12-06: possession exits of ADR-0009); first issued 2026-10-11', F)
blk = rep(blk, 'FR/NFR v1.3, ADR-0003, ADR-0004&lt;br&gt;', 'FR/NFR v1.3, ADR-0003, ADR-0004, ADR-0009&lt;br&gt;', F)
blk = rep(blk, 'so it is part of what the system shows at step 1.&lt;br&gt;',
          'so it is part of what the system shows at step 1. A resolved dispute does not always complete the loan: the item&amp;#39;s possession sets the exit (NOT_HANDED_OVER &amp;#8594; NO_SHOW with the dates released; WITH_BORROWER &amp;#8594; ACTIVE with the dates held; RETURNED or LOST &amp;#8594; COMPLETED), and only stages where that possession fits accept it. The case ends DECIDED either way; a withdrawal instead restores the saved previous state.&lt;br&gt;', F)
s = s[:i] + blk + s[j:]
open(F, 'w', encoding='utf-8', newline='\n').write(s)

# ---------- Membership decision activity ----------
F = 'membership_decision_activity_diagram.drawio'
s = open(F, encoding='utf-8').read()
def setv(s, cid, new):
    m = re.search(r'(<mxCell id="%s"[^>]*?value=")([^"]*)(")' % re.escape(cid), s)
    if not m:
        errs.append(f'{F}: no {cid}'); return s
    return s[:m.start(2)] + new + s[m.end(2):]
def getv(s, cid):
    return re.search(r'<mxCell id="%s"[^>]*?value="([^"]*)"' % re.escape(cid), s).group(1)
s = setv(s, 'v9', 'Answer the one-time challenge and allow 3 to 8 timed location fixes (optional); enter an invitation code (optional)')
s = setv(s, 'v10', 'Evaluate the fixes against the community&amp;#39;s boundary and the invitation in memory (A11 rule); discard the raw coordinates and accuracy (never stored)')
s = setv(s, 'v20', 'Store only the coarse outcome and flags; create the join request (M01)')
s = setv(s, 'e58', '[community not OPEN or outcome not VERIFIED]&lt;br&gt;request stays PENDING; the community&amp;#39;s moderators are notified')
s = setv(s, 'v22', 'APPROVED at once by the system (M09; membership_auto_approved in the audit log): role MEMBER, verification COMMUNITY_VERIFIED; no moderator step')
v1 = getv(s, 'v1')
s = s.replace(v1, v1.replace('v1.2 draft (iteration 2)', 'v1.3, 6 December 2026 (timed fixes; OPEN + VERIFIED branch before any moderator step; revocation consequence)'), 1)
v34 = getv(s, 'v34')
s = setv(s, 'v34', v34.replace('applicant notified (M04)', 'applicant notified (M04); verification COMMUNITY_VERIFIED'))
v80 = getv(s, 'v80')
new80 = v80.replace('(schema v2.4)', '(schema v2.4; TC-170)')
if new80 == v80: errs.append('v80 schema text')
new80 = new80 + '&lt;br&gt;&lt;b&gt;After approval:&lt;/b&gt; revoking a member&amp;#39;s last approved membership lowers the verification level to CONTACT_VERIFIED (PR #88, TC-337). Contact verification by OTP is deferred in FYP-1 (registration by e-mail).'
s = setv(s, 'v80', new80)
open(F, 'w', encoding='utf-8', newline='\n').write(s)
print('ERRORS' if errs else 'ok', errs)
