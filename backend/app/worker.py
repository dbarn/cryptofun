from __future__ import annotations

import time

from celery import Celery

from .config import settings
from .logging_config import configure_logging, get_logger
from .telemetry import init_sentry

configure_logging(settings)
init_sentry(settings, include_fastapi=False, include_celery=True)

logger = get_logger("worker")

celery_app = Celery(
    "backend",
    broker=settings.redis_url,
    backend=settings.redis_url,
)

celery_app.conf.update(
    task_track_started=True,
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    worker_max_tasks_per_child=100,
)


@celery_app.task(name="app.tasks.health_check")
def health_check() -> str:
    logger.info("worker.healthcheck")
    return "ok"


@celery_app.task(name="app.tasks.send_welcome_email")
def send_welcome_email(email: str) -> str:
    logger.info("worker.send_welcome_email.start", email=email)
    time.sleep(1)
    logger.info("worker.send_welcome_email.sent", email=email)
    return f"Welcome email dispatched to {email}"
