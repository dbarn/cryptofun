from __future__ import annotations

from fastapi.testclient import TestClient

from app.db import get_engine
from app.main import app
from app.models import Base


def setup_module() -> None:
    engine = get_engine()
    Base.metadata.create_all(bind=engine)


def teardown_module() -> None:
    engine = get_engine()
    Base.metadata.drop_all(bind=engine)


def test_health_endpoint_returns_ok() -> None:
    client = TestClient(app)
    response = client.get("/healthz")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"] is True


def test_metrics_endpoint_exposes_prometheus_metrics() -> None:
    client = TestClient(app)
    response = client.get("/metrics")
    assert response.status_code == 200
    assert "backend_request_latency_seconds" in response.text
