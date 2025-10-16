from __future__ import annotations

import time
from contextlib import contextmanager

from prometheus_client import CONTENT_TYPE_LATEST, CollectorRegistry, Counter, Gauge, Histogram, Info, generate_latest
from starlette.responses import Response

registry = CollectorRegistry()

REQUEST_LATENCY = Histogram(
    "backend_request_latency_seconds",
    "Request latency in seconds",
    labelnames=["method", "route"],
    registry=registry,
)

REQUEST_COUNT = Counter(
    "backend_request_count",
    "Total HTTP requests",
    labelnames=["method", "route", "status_code"],
    registry=registry,
)

REQUEST_EXCEPTIONS = Counter(
    "backend_request_exceptions_total",
    "Total HTTP exceptions raised by route",
    labelnames=["method", "route"],
    registry=registry,
)

DATABASE_HEALTH = Gauge(
    "backend_database_up",
    "Database connection health indicator (1 = healthy, 0 = unhealthy)",
    registry=registry,
)

REDIS_HEALTH = Gauge(
    "backend_redis_up",
    "Redis connection health indicator (1 = healthy, 0 = unhealthy)",
    registry=registry,
)

BUILD_INFO = Info(
    "backend_build_info",
    "Metadata about the running backend build",
    registry=registry,
)


def record_build_info(version: str | None, commit_sha: str | None) -> None:
    BUILD_INFO.info({
        "version": version or "unknown",
        "commit": commit_sha or "unknown",
    })


def metrics_response() -> Response:
    payload = generate_latest(registry)
    return Response(content=payload, media_type=CONTENT_TYPE_LATEST)


@contextmanager
def track_latency(method: str, route: str):
    start = time.perf_counter()
    try:
        yield
    except Exception:
        REQUEST_EXCEPTIONS.labels(method=method, route=route).inc()
        raise
    finally:
        REQUEST_LATENCY.labels(method=method, route=route).observe(time.perf_counter() - start)
