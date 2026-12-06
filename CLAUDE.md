# Digital Mohalla — CLAUDE.md

Neighbourhood resource-sharing platform (FAST-NUCES FYP). The technical core (the complex computing problem) is a **trust and risk decision engine**: it estimates whether a physical handover is safe from sparse, indirect, manipulable evidence, reports its own uncertainty, and recommends safeguards or human escalation. Listings, workflow, search and UI exist to feed or act on that decision.

**Current stage:** Iteration 2 (FYP-1 Final). `main` carries the iteration 2 release (PR #79: backend Slices 1 to 3, the native React Native frontend wired to all 55 API operations, the iteration 2 datasets and the HTML prototype) and deploys to Render. `feature/ui-fidelity` brings the app's layouts in line with the v3 prototype (desktop top nav, two-column pages with a side panel, landing and sign-in pages) and returns listing photos with items. The hardening work (PR #84, merged 5 December 2026) added `GET /auth/me` (console access and display name; no hard-coded names), a 401 sign-out, search on word starts and close spellings, community boundaries in the datasets, and the A11 location challenge with timed fixes (config 1.3.8; Locality design §3.4); 57 API operations. Present one build at a time; never add test counts across branches.

## Read first
- `docs/DigitalMohalla_Project_Context.md` — full handoff: modules, lifecycle, engine maths, scope, plan, tests, decisions log. Where it and a source file disagree, the source file wins; flag the conflict.
- `docs/DigitalMohalla_Tech_Stack.md` — stack, ADR-0005, repo layout, CI/CD, hosting options.
- `starter files/more project details/` — use cases, FR/NFR, ADRs, overview, roadmap, iteration 1 plan.

Open this context file for any task touching the lifecycle, assurance engine, event schema, or iteration scope before changing code.

## Stack (see tech stack doc for detail)
- Backend: Python 3.12, FastAPI, PostgreSQL 16 (`btree_gist`), SQLAlchemy 2.0 (sync) + Alembic, psycopg 3, NumPy/SciPy. Managed with **uv**.
- Frontend: React Native via Expo (TypeScript, Expo Router, React Native Paper, TanStack Query). Android + web build. iOS not targeted.
- CI/CD: GitHub Actions; Docker image deployed to Render (API and static web app), database on Neon PostgreSQL 16 (ADR-0011).

## Layout
```text
backend/   app/{api, domain/{lifecycle, assurance/{estimation,indirect,detection,policy}, moderation, accounts}, infra/{db,eventstore}, config}
           config/engine.json, alembic/, tests/{unit,integration,scenarios}
frontend/  src/app/(app) (signed-in screens: (tabs), request/, case/, console/ …), src/ui (primitives), src/api (generated client + hooks)
infra/     docker-compose.yml, Caddyfile, deploy/ (to create)
scripts/   seed, reset, load tests
docs/      adr/ (pointer), design/ (ADRs in 03_architecture, Form 13 in 00_management), ai-usage-log.md
```

## Commands
Backend (run from `backend/`):
```bash
uv sync                     # install from lock file
uv run pytest               # tests
uv run ruff check . && uv run ruff format --check .
uv run mypy app             # whole app (CI runs the same)
uv run alembic upgrade head # migrations
```
Frontend (run from `frontend/`; use `npx expo install <pkg>` to add packages, not `npm install`):
```bash
npx expo start              # dev server (add --web for web)
npx expo lint
npx tsc --noEmit
npx jest                    # once jest config is added
```
`frontend/AGENTS.md` says Expo APIs change between SDKs: check the versioned docs at https://docs.expo.dev/llms.txt before writing Expo code. Dev tools were installed with `--legacy-peer-deps` because the template ships TypeScript 6 and `openapi-typescript` wants 5.

## Run the app locally (web)
Needs PostgreSQL 16 (dev DB `digitalmohalla` on port 5433) and `backend/.env` plus `frontend/.env.local` (see the `.env.example` files).
```bash
cd backend && uv run python ../scripts/seed_demo.py --reset   # synthetic users and items
cd backend && uv run uvicorn app.main:app --port 8000          # API
cd frontend && npm run web -- --port 8081                      # Expo web app (first bundle takes minutes)
cd frontend && npm run api:generate                            # after any backend schema change (export openapi.json first)
```
The UI follows the v3 prototype (`prototype/`): design tokens in `frontend/src/theme/tokens.ts` (light and dark, emerald primary; saffron, coral, sky and violet carry meaning only), primitives in `frontend/src/ui/`, one hook per API operation in `frontend/src/api/hooks.ts`. Routes: `src/app/(app)/` for signed-in screens, `(tabs)` for Home, Borrow, Community and Activity, `console/` for moderators and admins (guarded by `console/_layout.tsx` using `can_moderate` from `GET /auth/me`; the API still checks every call). Later modules (forum, events, vendors, kameti, assistant, insights, ask the mohalla) are labelled previews in `src/lib/soon.ts` with no backend.

## Rules (summary; full text in the context doc §2)
- Small diffs; no rewrites; don't touch files outside the task; don't delete things unasked. Simplest thing that meets the spec: no extra frameworks.
- Map work to a module (context doc §4). If it maps to nothing, question it. Stay in frozen scope; out-of-scope needs a formal change request (Form 12) — push back first.
- **The event schema is frozen.** Don't add/rename fields or event types without flagging it (needs sign-off from all three students). If a task touches engine internals, the schema or the event log and is bigger than it looks, stop and flag it.
- Tunable parameters live in versioned config (`backend/config/engine.json`), never hardcoded; every stored assessment records `config_version`.
- Tests for anything touching state transitions, trust maths, propagation or detection. Every invalid transition is tested. Deterministic, fixed seeds.
- Assurance state is separate from lifecycle state. Never show a single trust number to users. Indirect evidence alone never yields SUFFICIENT_EVIDENCE. No restriction without human review. Zero history is INSUFFICIENT_EVIDENCE, not a negative finding.
- Call it a "recency-weighted Beta posterior" (never "Beta-Binomial"). Never say "AI-powered".
- Privacy: approximate location only; no exact addresses, no CNIC; no location or identifiers in logs or API responses. Synthetic data and attack scenarios are labelled synthetic everywhere.
- Don't fabricate references, data, results or metrics. Separate what was verified from what is inferred; give numbers, not adjectives. After a change, say what ran, what passed, what is untested.
- Anything user-facing is decision support, not a guarantee.

## Academic integrity
- After any substantial AI-assisted change, append to `docs/ai-usage-log.md`: date, what, files, who reviewed.
- Keep the dependency register (Form 13, `docs/design/00_management/Form13_Dependency_Register.md`) current: rerun `scripts/dependency_register.py` after adding or upgrading a dependency.
- Write nothing the team couldn't explain at a viva; add a plain-language note on complex code or maths.

## Open items
Approved and recorded on 6 December 2026 (`docs/design/00_management/Scope_Baseline_and_Change_Record.md` v1.1, section 4; ADRs v1.4): the 60-FR scope and CR-01 to CR-10, R4 before R3 for a high-value newcomer (ADR-0010), OPEN joining after a VERIFIED check (FR-A-09), the OTP deferral, and no interviews or surveys (location answered by A11 and the pilot). Still awaiting the supervisor: the ES-09/ES-10 definition (the release keeps `main`'s cast from #72 and #78 by team choice on 2 December). Don't record it as decided until it is.
Mid-eval date, hosting (number to be fixed: ADR-0006 is already the trust-edge weight rule), event-specific data field (N-6), locality method: see context doc §15. Don't invent values for these; ask.
Decided 13 October (`docs/design/00_management/Team_Decisions_2026-10-13.md`): S1 Fatima Khursheed, S2 Areeba Javed, S3 Minahil Kashif; ADR-0006 accepted as experimental; outcome mapping; SUFFICIENT_EVIDENCE thresholds as in engine.json (initial); ES-05 = R8; ES-13 = R9; Android only for device testing.
