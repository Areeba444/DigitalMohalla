from fastapi.testclient import TestClient

from app.main import app


def test_health_returns_ok() -> None:
    response = TestClient(app).get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_tc329_version_names_the_api_and_the_engine_config() -> None:
    """Expected: /version gives the API version and the engine config version, so a reviewer can
    tell which build and which thresholds a deployment runs."""
    from app.config.engine_config import load_engine_config

    body = TestClient(app).get("/version").json()
    assert body["api"] == app.version
    assert body["config_version"] == load_engine_config().config_version
    assert "commit" in body
