from __future__ import annotations

import uuid
from typing import Any, Awaitable, Callable

import redis
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware

from . import api
from .config import settings
from .db import check_database_health
from .logging_config import bind_request_context, clear_request_context, configure_logging, get_logger
from .metrics import DATABASE_HEALTH, REDIS_HEALTH, REQUEST_COUNT, record_build_info, metrics_response, track_latency
from .telemetry import init_sentry

configure_logging(settings)
init_sentry(settings)
record_build_info(settings.release, settings.commit_sha)

logger = get_logger("app")
app = FastAPI(title=settings.app_name, version=settings.release or "0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api.router)


@app.on_event("startup")
async def on_startup() -> None:
    logger.info("application.startup", environment=settings.environment)


@app.on_event("shutdown")
async def on_shutdown() -> None:
    logger.info("application.shutdown")


@app.middleware("http")
async def request_logger(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
    bind_request_context(request_id=request_id, path=request.url.path)
    logger.info(
        "request.received",
        method=request.method,
        path=request.url.path,
        client=request.client.host if request.client else None,
    )

    route = request.scope.get("path", request.url.path)

    try:
        with track_latency(request.method, route):
            response = await call_next(request)
    except HTTPException as exc:
        REQUEST_COUNT.labels(method=request.method, route=route, status_code=str(exc.status_code)).inc()
        logger.warning("request.failed", status_code=exc.status_code, detail=exc.detail)
        raise
    except Exception:
        REQUEST_COUNT.labels(method=request.method, route=route, status_code="500").inc()
        logger.exception("request.failed")
        raise
    else:
        REQUEST_COUNT.labels(method=request.method, route=route, status_code=str(response.status_code)).inc()
        response.headers["x-request-id"] = request_id
        logger.info("request.completed", status_code=response.status_code)
        return response
    finally:
        clear_request_context()


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("application.unhandled_exception", error=str(exc))
    return JSONResponse(status_code=500, content={"detail": "Internal Server Error"})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    logger.warning("application.validation_error", errors=exc.errors())
    return JSONResponse(status_code=422, content={"detail": exc.errors()})


@app.get("/healthz")
async def healthz() -> JSONResponse:
    db_ok = check_database_health() if settings.enable_db_healthcheck else True
    DATABASE_HEALTH.set(1 if db_ok else 0)

    redis_ok = _check_redis_health() if settings.enable_redis_healthcheck else True
    REDIS_HEALTH.set(1 if redis_ok else 0)

    healthy = db_ok and redis_ok
    payload: dict[str, Any] = {
        "status": "ok" if healthy else "degraded",
        "database": db_ok,
        "redis": redis_ok,
        "environment": settings.environment,
    }
    status_code = 200 if healthy else 503
    return JSONResponse(status_code=status_code, content=payload)


@app.get("/metrics")
def metrics() -> Response:
    return metrics_response()


@app.get("/readyz")
async def readyz() -> JSONResponse:
    return JSONResponse(status_code=200, content={"status": "ready"})


def _check_redis_health() -> bool:
    try:
        client = redis.from_url(settings.redis_url, socket_connect_timeout=2, socket_timeout=2)
        client.ping()
        return True
    except Exception as exc:  # pragma: no cover - logging only
        logger.error("redis.healthcheck.failed", error=str(exc))
        return False
