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

PUSH_NOTIFICATIONS_ENQUEUED = Counter(
    "backend_push_notifications_enqueued_total",
    "Total push notifications queued for delivery",
    labelnames=["provider", "platform", "notification_type"],
    registry=registry,
)

PUSH_NOTIFICATIONS_SENT = Counter(
    "backend_push_notifications_sent_total",
    "Total push notifications successfully delivered",
    labelnames=["provider", "platform", "notification_type"],
    registry=registry,
)

PUSH_NOTIFICATIONS_FAILED = Counter(
    "backend_push_notifications_failed_total",
    "Total push notifications that failed to deliver",
    labelnames=["provider", "platform", "notification_type"],
    registry=registry,
)

PUSH_NOTIFICATION_RETRIES = Counter(
    "backend_push_notifications_retried_total",
    "Total push notification retry attempts",
    labelnames=["provider", "platform", "notification_type"],
    registry=registry,
)

PUSH_NOTIFICATION_LATENCY = Histogram(
    "backend_push_notification_latency_seconds",
    "Latency of push notification delivery attempts",
    labelnames=["provider", "platform", "notification_type"],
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


@contextmanager
def track_push_latency(provider: str, platform: str, notification_type: str):
    start = time.perf_counter()
    try:
        yield
    finally:
        PUSH_NOTIFICATION_LATENCY.labels(provider=provider, platform=platform, notification_type=notification_type).observe(
            time.perf_counter() - start
        )
