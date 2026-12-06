"""SSD-A3 (page 5) brought to the snapshot: timed fixes after a one-time challenge, OPEN + VERIFIED approval (M09), OTP deferral."""
import os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)))
F = 'ssd_diagrams.drawio'
s = open(F, encoding='utf-8').read()
i = s.find('name="SSD-A3'); j = s.find('<diagram', i + 10)
blk = s[i:j]
errs = []

def setv(b, cid, new):
    m = re.search(r'(<mxCell id="%s"[^>]*?value=")([^"]*)(")' % re.escape(cid), b)
    if not m:
        errs.append(cid); return b
    return b[:m.start(2)] + new + b[m.end(2):]

blk = setv(blk, 'v1', '&lt;b&gt;SSD-A3: Select neighbourhood and request community membership&lt;/b&gt;&lt;br&gt;&lt;b&gt;Document:&lt;/b&gt; behaviour design, iteration 2, DA-12 (Student 3), v1.1, 6 December 2026 (timed fixes; OPEN + VERIFIED approval; OTP deferral)&lt;br&gt;&lt;b&gt;FRs realised:&lt;/b&gt; FR-A-06, FR-A-07, FR-A-08, FR-A-09, NFR-PR-01.&lt;br&gt;&lt;b&gt;Rationale:&lt;/b&gt; The member sees only coarse outcomes. The answer to a one-time challenge (3 to 8 timed fixes) and the invitation code are checked inside the system and discarded, so no coordinate ever appears in a reply, a log or a stored row (A11, D13). In an OPEN community a VERIFIED request is approved at once (M09, TC-170); every other request waits for a moderator, and nothing is rejected automatically. Until OTP is built (FR-A-02) a newly registered account may ask to join.')
blk = setv(blk, 'e12', '3: checkLocality(challenge, timedFixes[3..8]?, invitationCode)')
blk = setv(blk, 'v25', '[permission refused, boundary home, weak fix or fixes failing the challenge check (3a, 3b)]')
blk = setv(blk, 'e32', 'OPEN and VERIFIED: membership APPROVED (M09); otherwise request PENDING, moderators notified (M01)')
s = s[:i] + blk + s[j:]
open(F, 'w', encoding='utf-8', newline='\n').write(s)
print('errors:', errs)
