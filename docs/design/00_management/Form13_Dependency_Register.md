# Form 13: Dependency register

| Field | Value |
| :--- | :--- |
| Generated | 2026-12-06 by `scripts/dependency_register.py` from the installed packages |
| Scope | Direct dependencies of the backend and the frontend, plus services, models, fonts and data sources |
| Audits | `pip-audit` and `npm audit` (production) block CI; accepted advisories are in `frontend/audit-allowlist.json` with a reason and an expiry date |
| Updates | Dependabot, weekly, to `develop` (`.github/dependabot.yml`) |

Transitive packages are pinned by `backend/uv.lock` and `frontend/package-lock.json`. Regenerate this file when a direct dependency is added, removed or upgraded.

## Backend (Python)

| Package | Version | Licence | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| alembic | 1.20.0 | MIT | runtime | Database migrations |
| argon2-cffi | 25.1.0 | MIT | runtime | Password hashing |
| fastapi | 0.143.2 | MIT | runtime | HTTP API framework |
| numpy | 2.5.4 | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 | runtime | Numerics for the assurance engine |
| pillow | 13.0.0 | MIT-CMU | runtime | Photo re-encoding with metadata removed (ADR-0014) |
| psycopg | 3.3.6 | LGPL-3.0-only | runtime | PostgreSQL driver |
| pydantic | 2.14.3 | MIT | runtime | Request and response validation |
| pydantic-settings | 2.16.0 | MIT | runtime | Settings from environment variables |
| pyjwt | 2.15.1 | MIT | runtime | Login tokens |
| python-multipart | 0.0.32 | Apache-2.0 | runtime | Photo upload forms |
| pyyaml | 6.0.3 | MIT License | runtime | YAML reading for fixtures and config tools |
| scipy | 1.18.1 | BSD License | runtime | Beta intervals in the assurance engine |
| sqlalchemy | 2.1.4 | MIT | runtime | SQL toolkit |
| structlog | 26.1.0 | MIT OR Apache-2.0 | runtime | Structured logs |
| uvicorn | 0.54.0 | BSD-3-Clause | runtime | ASGI server |
| fastembed | 0.9.1 | Apache-2.0 | runtime (semantic extra) | Sentence embeddings for meaning-based search (ADR-0016) |
| bandit | 1.9.4 | Apache-2.0 | development | Security scan in CI |
| httpx | 0.28.1 | BSD License | development | Test client transport |
| hypothesis | 6.169.0 | MPL-2.0 | development | Property-based and fuzz tests |
| locust | 2.46.7 | MIT License | development | Load tests (NFR latency) |
| mypy | 2.4.0 | MIT | development | Type checking in CI |
| networkx | 3.7 | BSD-3-Clause | development | Oracle for k-hop tests |
| pip-audit | 2.10.1 | Apache Software License | development | Known-vulnerability audit in CI |
| pre-commit | 4.7.0 | MIT | development | Local commit hooks |
| pytest | 9.1.1 | MIT | development | Test runner |
| pytest-cov | 7.1.0 | MIT | development | Coverage in CI |
| ruff | 0.17.1 | MIT | development | Lint and format |

## Frontend (npm)

| Package | Version | Licence | Scope | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| @expo-google-fonts/fraunces | 0.4.1 | MIT AND OFL-1.1 | runtime |  |
| @expo-google-fonts/geist | 0.4.2 | MIT AND OFL-1.1 | runtime |  |
| @expo-google-fonts/geist-mono | 0.4.3 | MIT AND OFL-1.1 | runtime |  |
| @expo-google-fonts/plus-jakarta-sans | 0.4.2 | MIT AND OFL-1.1 | runtime |  |
| @expo/ui | 57.0.26 | MIT | runtime |  |
| @react-native-async-storage/async-storage | 2.2.0 | MIT | runtime |  |
| @tanstack/react-query | 5.104.3 | MIT | runtime |  |
| expo | 57.0.34 | MIT | runtime |  |
| expo-constants | 57.0.25 | MIT | runtime |  |
| expo-device | 57.0.2 | MIT | runtime |  |
| expo-font | 57.0.4 | MIT | runtime |  |
| expo-glass-effect | 57.0.5 | MIT | runtime |  |
| expo-image | 57.0.5 | MIT | runtime |  |
| expo-image-picker | 57.0.20 | MIT | runtime |  |
| expo-linking | 57.0.12 | MIT | runtime |  |
| expo-location | 57.0.20 | MIT | runtime |  |
| expo-router | 57.0.32 | MIT | runtime |  |
| expo-secure-store | 57.0.4 | MIT | runtime |  |
| expo-splash-screen | 57.0.9 | MIT | runtime |  |
| expo-status-bar | 57.0.1 | MIT | runtime |  |
| expo-symbols | 57.0.3 | MIT | runtime |  |
| expo-system-ui | 57.0.4 | MIT | runtime |  |
| expo-updates | 57.0.28 | MIT | runtime |  |
| expo-web-browser | 57.0.3 | MIT | runtime |  |
| lucide-react-native | 1.84.0 | ISC | runtime |  |
| openapi-fetch | 0.17.0 | MIT | runtime |  |
| react | 19.2.3 | MIT | runtime |  |
| react-dom | 19.2.3 | MIT | runtime |  |
| react-hook-form | 7.90.0 | MIT | runtime |  |
| react-native | 0.86.3 | MIT | runtime |  |
| react-native-gesture-handler | 2.32.0 | MIT | runtime |  |
| react-native-paper | 5.15.3 | MIT | runtime |  |
| react-native-reanimated | 4.5.1 | MIT | runtime |  |
| react-native-safe-area-context | 5.7.0 | MIT | runtime |  |
| react-native-screens | 4.26.2 | MIT | runtime |  |
| react-native-svg | 15.15.4 | MIT | runtime |  |
| react-native-web | 0.21.4 | MIT | runtime |  |
| react-native-worklets | 0.10.1 | MIT | runtime |  |
| zod | 4.6.6 | MIT | runtime |  |
| @playwright/test | 1.64.1 | Apache-2.0 | development |  |
| @react-native/jest-preset | 0.86.3 | MIT | development |  |
| @testing-library/react-native | 14.1.0 | MIT | development |  |
| @types/jest | 30.0.0 | MIT | development |  |
| @types/react | 19.2.18 | MIT | development |  |
| eslint | 9.39.5 | MIT | development |  |
| eslint-config-expo | 57.0.2 | MIT | development |  |
| jest | 30.5.2 | MIT | development |  |
| jest-expo | 57.0.6 | MIT | development |  |
| openapi-typescript | 7.13.0 | MIT | development |  |
| prettier | 3.9.10 | MIT | development |  |
| test-renderer | 1.3.1 | MIT | development |  |
| typescript | 6.0.3 | Apache-2.0 | development |  |

## Services, models, fonts and data

| Item | Version or plan | Licence or terms | Purpose |
| :--- | :--- | :--- | :--- |
| Render (web service and static site) | free plan | Render terms of service | Hosting the API and the web app (ADR-0011) |
| Neon PostgreSQL 16 | free plan | Neon terms of service | Database, including photo bytes (ADR-0011, ADR-0014 amendment) |
| GitHub Actions | free for public repositories | GitHub terms of service | CI and the scheduled-jobs trigger (ADR-0012) |
| BAAI/bge-small-en-v1.5 (model) | baked into the API image | MIT | Sentence embeddings for search (ADR-0016) |
| Google Fonts: Fraunces, Geist, Plus Jakarta Sans | via @expo-google-fonts | SIL Open Font License 1.1 | App typography |
| Epinions and Bitcoin OTC/Alpha (shape statistics only) | no rows copied | see data/README.md | Calibrating the synthetic dataset |
