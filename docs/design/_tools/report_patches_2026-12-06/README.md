# Diagram edits made for the FYP-1 final report (6 December 2026)

On 6 December 2026, while the FYP-1 final report (v2.2 to v2.5) was revised after the supervisor's reviews, 13 diagrams were brought to the snapshot (`4743639`, schema v2.5, config 1.3.8) by editing the generated `.drawio` files directly. The three scripts here applied part of those edits (text substitutions that fail loudly when a target is not found exactly once):

- `patch_dio.py`: ER diagram (photo_blob, schema v2.5), high-level architecture and component diagram (photo bytes in PostgreSQL), layer diagram;
- `patch_dio2.py`: membership and dispute views (OPEN + VERIFIED approval, possession-based dispute exits);
- `patch_dio3.py`: SSD-A3 (page 5): timed fixes after a one-time challenge, OPEN + VERIFIED approval (M09), OTP deferral.

They ran in one folder holding the generated `.drawio` files (`os.chdir` to their own folder). The committed `.drawio` files already contain the result, so do not run them again.

**Source of truth.** For these diagrams the committed `.drawio` file is the source of truth: class diagram, component, high-level architecture, layer, ER, membership state machine, sequences (c), (d), (e) and (i), membership-decision activity, DFD and SSDs. Their Python generators reproduce the version before 6 December; running one would undo the edits. The deployment diagram is the exception: `04_deployment/generate_deployment.py` (DA-17 v1.4) reproduces its `.drawio` exactly. Export with `python _tools/export_png.py <folder>` from `docs/design`.

Drafted with Claude Code; reviewed by Fatima Khursheed.
