# Demo scenario runbook: ES-01, ES-02, ES-13 and ES-13b (review DM18)

| Field | Value |
| :--- | :--- |
| Owner | Minahil Kashif (cases and run); Fatima Khursheed (loader); Areeba Javed (presentation) |
| Written | 30 November 2026, drafted with Claude Code |
| Build | `main` at f58f67d plus this branch; config `1.3.0-iteration1-draft` |
| Data | `data/derived/standard`, SYNTHETIC. No real person, address or identifier |

The basic `scripts/seed_demo.py` makes five users and three items. It has no loan history, so ES-02 and ES-13 cannot be shown with it. This runbook uses the dataset loader instead, which loads the full scenario cast with its histories and trust edges, and gives every synthetic user the demo password.

## 1. Set up (once per run)

Needs PostgreSQL 16 and `backend/.env` (see `backend/.env.example`). Use a database whose name ends in `_test`; the loader refuses any other unless told otherwise. Set `TEST_DATABASE_URL` to it.

```bash
cd backend
uv run python ../scripts/load_dataset.py ../data/derived/standard --reset --demo-logins
```

Expected last lines: `demo logins set for 92 synthetic users (see DEMO_PASSWORD)` and `verified`.

Start the API against the same database (set `DATABASE_URL` to the `_test` database for this terminal), then the web app:

```bash
cd backend
uv run uvicorn app.main:app --port 8000
```

```bash
cd frontend
npm run web -- --port 8081
```

The password for every account below is `DEMO_PASSWORD` in `scripts/load_dataset.py` (the same throwaway value as `seed_demo.py`).

## 2. The cases

Sign in as the borrower, open the item, and request it for two days at least 60 days ahead (dates already booked are refused). Then open the request to see the assessment.

| Case | Sign in as (borrower) | Item (lender) | Expected state and rule | What it shows |
| :--- | :--- | :--- | :--- | :--- |
| ES-01 | `es01-newcomer@synthetic.invalid` | Power Drill (`cast-L1@synthetic.invalid`) | INSUFFICIENT_EVIDENCE, R3 | No history is an absence of evidence, never a negative finding; the lender decides |
| ES-02 | `es02-borrower@synthetic.invalid` | Rice Cooker (`cast-L2@synthetic.invalid`) | SUFFICIENT_EVIDENCE, R7 | Ten verified loans of the same kind give a narrow interval |
| ES-13 | `es13-v@synthetic.invalid` | Mini Projector (`es13-u@synthetic.invalid`) | REVIEW_RECOMMENDED, R9 | Thin direct history, but community paths from the lender through two neighbours |
| ES-13b | `es13-v_nopath@synthetic.invalid` | Mini Projector (`es13-u@synthetic.invalid`) | INSUFFICIENT_EVIDENCE, R6_SPARSE | The same direct history with no community paths: the changed input (LV2) |

ES-13 against ES-13b is the changed-input check: the borrowers have the same kind and amount of direct history, and only the community paths differ. The explanation of ES-13 names the paths and says the request would be INSUFFICIENT_EVIDENCE without them. Indirect evidence alone never gives SUFFICIENT_EVIDENCE.

To run it again from the start, repeat section 1 (`--reset` wipes and reloads the data).

## 3. Runs

Record every run here, including failures. A run by another member is the reproduction check the review asks for.

| Date | Who ran it | Build | How | ES-01 | ES-02 | ES-13 | ES-13b | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 30 Nov 2026 | Minahil (with Claude Code) | f58f67d | API calls (sign in, `POST /api/v1/requests`, `GET /api/v1/requests/{id}`) on a local `_test` database | INSUFFICIENT_EVIDENCE, R3 | SUFFICIENT_EVIDENCE, R7 | REVIEW_RECOMMENDED, R9 | INSUFFICIENT_EVIDENCE, R6_SPARSE | All four as expected. ES-02 counted 10 loans, 5.6 effective outcomes at the run date. Not run through the web screens |
| | Fatima or Areeba, from this page alone | | | | | | | Write down any step that was unclear |

## 4. Limits

- The engine weighs evidence by age at the moment of the request, so effective-outcome numbers shift with the run date. The states and rules above held on 30 November 2026.
- This shows conformance on synthetic cases. It is not a measure of prediction quality (Evaluation Protocol v0, section 1).
- The deployed site (Neon) is not used here: loading data there replaces its contents and needs the team's go-ahead.
