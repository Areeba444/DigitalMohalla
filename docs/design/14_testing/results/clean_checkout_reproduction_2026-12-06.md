# Clean-checkout reproduction of v0.2.0-final1 (6 December 2026)

| Field | Value |
| :--- | :--- |
| Purpose | Review items DM01/DM13 and the supervisor's request for a member to rebuild the release from a clean checkout (FYP-1 final report, Section 8.8) |
| Revision | tag `v0.2.0-final1` = `474363924777d15c257e0c20d7e55ab97604b66b`, freshly cloned from GitHub into an empty folder (no earlier build, no virtual environment, no `node_modules`) |
| Machine | Fatima Khursheed's laptop: Windows 11 Pro, Python 3.12.10 (uv 0.13.0), Node 24.13.1 / npm 11.8.0, Docker Desktop 29.8.2 running `pgvector/pgvector:pg16` (PostgreSQL 16.16) on port 5433 |
| Run by | Fatima Khursheed, with Claude Code running the commands of the recipe (AI usage log, 6 December 2026) |
| Time | 6 December 2026, 16:28 to 16:44 UTC (clone 16:28; build and tests 16:34:40 to 16:43:50) |

## Steps (report Section 8.8) and results

| Step | Command | Result |
| :--- | :--- | :--- |
| 1 | `git clone --branch v0.2.0-final1 https://github.com/Areeba444/DigitalMohalla.git` | HEAD `4743639` (tag v0.2.0-final1) |
| 2 | `docker run -d -p 5433:5432 -e POSTGRES_PASSWORD=dm_dev_pw pgvector/pgvector:pg16`; `create database digitalmohalla` and `digitalmohalla_test`; copy `backend/.env.example` (new random `JWT_SECRET`) and `frontend/.env.example` | Databases created. The recipe's alternative, `infra/docker-compose.yml`, does not exist at the tag; the report now gives the `docker run` command |
| 3 | `uv sync --locked`; `uv run alembic upgrade head`; `uv run python ../scripts/seed_demo.py --reset` | Installed from `uv.lock`; migrations 0001 to 0006 ran, head `0006`; 5 synthetic users and 3 items seeded |
| 3a | `uv run ruff check . ../data/generators ../scripts`; `uv run mypy app`; `uv run bandit -q -r app` | All checks passed; mypy: no issues in 113 source files; bandit: no findings (exit 0) |
| 5 | `uv run pytest --cov=app` with `TEST_DATABASE_URL` on `digitalmohalla_test` | **1,023 passed, 2 warnings in 273.52 s; 96% line coverage, 5,233 statements, 189 missed**: the same counts as CI run 47564157575 (95.70 s on the GitHub runner) |
| 4 | `npm ci --legacy-peer-deps` (frontend) | Installed |
| 5 | `npx jest --ci` | First (cold) run: 25 of 26 passed; one case in `__tests__/screens-test.tsx` (suite at line 151) failed. The suite alone, then two full reruns: **26 of 26 passed** each time. CI: 26 of 26 |
| 4 | `npx expo export --platform web` | `dist` exported (Expo printed "Something prevented Expo from exiting" after the export completed) |

## What it shows

- The release builds and passes its backend checks from the public repository and the lock files alone, with the same test count and coverage as CI, so the CI result does not depend on a CI-only setting.
- The one frontend failure appeared only on the first run, with a cold transform cache, and did not recur in three runs; it is recorded as a flaky local case, not a defect of the release. The local Jest loading failure of 3 December (report Table 7.4) did not occur on this clean checkout.
- After the run: the standard synthetic dataset was loaded with `uv run python ../scripts/load_dataset.py ../data/derived/standard --allow-non-test --reset --demo-logins`, and the API (port 8000) and the exported web app (port 8081) were run on it. Three screens were captured for the report's user manual (keyword search, a lender's evidence report, the moderator console); search showed the keyword-only notice because the semantic extra was not installed.
- Not covered: meaning-based search with the semantic extra (`uv sync --extra semantic`), and the latency and k-hop scripts.
