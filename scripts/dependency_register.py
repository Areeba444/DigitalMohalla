"""Writes the dependency register (Form 13) from what is actually installed.

Direct dependencies only: backend/pyproject.toml (runtime, the `semantic` extra and the dev group)
and frontend/package.json (dependencies and devDependencies). Versions and licences are read from
the installed packages, so run it after `uv sync --extra semantic` (backend) and `npm ci`
(frontend):

    uv run --project backend --extra semantic python scripts/dependency_register.py

Services and data the project uses but does not install are listed by hand at the end.
"""

import json
import re
import tomllib
from datetime import date
from importlib import metadata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "design" / "00_management" / "Form13_Dependency_Register.md"

PURPOSE = {
    "alembic": "Database migrations",
    "argon2-cffi": "Password hashing",
    "fastapi": "HTTP API framework",
    "numpy": "Numerics for the assurance engine",
    "pillow": "Photo re-encoding with metadata removed (ADR-0014)",
    "psycopg": "PostgreSQL driver",
    "pydantic": "Request and response validation",
    "pydantic-settings": "Settings from environment variables",
    "pyjwt": "Login tokens",
    "python-multipart": "Photo upload forms",
    "pyyaml": "YAML reading for fixtures and config tools",
    "scipy": "Beta intervals in the assurance engine",
    "sqlalchemy": "SQL toolkit",
    "structlog": "Structured logs",
    "uvicorn": "ASGI server",
    "fastembed": "Sentence embeddings for meaning-based search (ADR-0016)",
    "bandit": "Security scan in CI",
    "httpx": "Test client transport",
    "hypothesis": "Property-based and fuzz tests",
    "locust": "Load tests (NFR latency)",
    "mypy": "Type checking in CI",
    "networkx": "Oracle for k-hop tests",
    "pip-audit": "Known-vulnerability audit in CI",
    "pre-commit": "Local commit hooks",
    "pytest": "Test runner",
    "pytest-cov": "Coverage in CI",
    "ruff": "Lint and format",
}


def name_of(requirement: str) -> str:
    return re.split(r"[<>=~!\[; ]", requirement, maxsplit=1)[0]


def py_licence(dist: metadata.Distribution) -> str:
    meta = dist.metadata
    expr = meta.get("License-Expression")
    if expr:
        return expr
    classifiers = [
        c.split(" :: ")[-1] for c in meta.get_all("Classifier") or [] if c.startswith("License ::")
    ]
    if classifiers:
        return "; ".join(sorted(set(classifiers)))
    text = (meta.get("License") or "").strip().splitlines()
    return text[0][:60] if text else "see package"


def python_rows() -> list[tuple[str, str, str, str, str]]:
    project = tomllib.loads((ROOT / "backend" / "pyproject.toml").read_text(encoding="utf-8"))
    groups = [
        ("runtime", project["project"]["dependencies"]),
        ("runtime (semantic extra)", project["project"]["optional-dependencies"]["semantic"]),
        ("development", project["dependency-groups"]["dev"]),
    ]
    rows = []
    for scope, reqs in groups:
        for req in reqs:
            name = name_of(req)
            try:
                dist = metadata.distribution(name)
                version, licence = dist.version, py_licence(dist)
            except metadata.PackageNotFoundError:
                version, licence = "not installed", "check"
            rows.append((name, version, licence, scope, PURPOSE.get(name, "")))
    return rows


def npm_rows() -> list[tuple[str, str, str, str, str]]:
    pkg = json.loads((ROOT / "frontend" / "package.json").read_text(encoding="utf-8"))
    rows = []
    for scope, deps in (
        ("runtime", pkg.get("dependencies", {})),
        ("development", pkg.get("devDependencies", {})),
    ):
        for name in sorted(deps):
            manifest = ROOT / "frontend" / "node_modules" / name / "package.json"
            if manifest.exists():
                data = json.loads(manifest.read_text(encoding="utf-8"))
                licence = data.get("license") or "see package"
                rows.append((name, data.get("version", "?"), str(licence), scope, ""))
            else:
                rows.append((name, deps[name], "not installed", scope, ""))
    return rows


SERVICES = [
    (
        "Render (web service and static site)",
        "free plan",
        "Render terms of service",
        "Hosting the API and the web app (ADR-0011)",
    ),
    (
        "Neon PostgreSQL 16",
        "free plan",
        "Neon terms of service",
        "Database, including photo bytes (ADR-0011, ADR-0014 amendment)",
    ),
    (
        "GitHub Actions",
        "free for public repositories",
        "GitHub terms of service",
        "CI and the scheduled-jobs trigger (ADR-0012)",
    ),
    (
        "BAAI/bge-small-en-v1.5 (model)",
        "baked into the API image",
        "MIT",
        "Sentence embeddings for search (ADR-0016)",
    ),
    (
        "Google Fonts: Fraunces, Geist, Plus Jakarta Sans",
        "via @expo-google-fonts",
        "SIL Open Font License 1.1",
        "App typography",
    ),
    (
        "Epinions and Bitcoin OTC/Alpha (shape statistics only)",
        "no rows copied",
        "see data/README.md",
        "Calibrating the synthetic dataset",
    ),
]


def table(rows: list[tuple[str, ...]], head: tuple[str, ...]) -> str:
    out = ["| " + " | ".join(head) + " |", "| " + " | ".join(":---" for _ in head) + " |"]
    out += ["| " + " | ".join(cell.replace("|", "/") for cell in r) + " |" for r in rows]
    return "\n".join(out)


def main() -> None:
    head = ("Package", "Version", "Licence", "Scope", "Purpose")
    text = f"""# Form 13: Dependency register

| Field | Value |
| :--- | :--- |
| Generated | {date.today().isoformat()} by `scripts/dependency_register.py` from the installed packages |
| Scope | Direct dependencies of the backend and the frontend, plus services, models, fonts and data sources |
| Audits | `pip-audit` and `npm audit` (production) block CI; accepted advisories are in `frontend/audit-allowlist.json` with a reason and an expiry date |
| Updates | Dependabot, weekly, to `develop` (`.github/dependabot.yml`) |

Transitive packages are pinned by `backend/uv.lock` and `frontend/package-lock.json`. Regenerate this file when a direct dependency is added, removed or upgraded.

## Backend (Python)

{table(python_rows(), head)}

## Frontend (npm)

{table(npm_rows(), head)}

## Services, models, fonts and data

{table(SERVICES, ("Item", "Version or plan", "Licence or terms", "Purpose"))}
"""
    OUT.write_text(text, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
