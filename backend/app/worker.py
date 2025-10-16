from __future__ import annotations

import time
from typing import Any

from celery import Celery
from sqlalchemy import select

from .config import settings
from .db import session_scope
from .logging_config import configure_logging, get_logger
from .metrics import (
    PUSH_NOTIFICATION_RETRIES,
    PUSH_NOTIFICATIONS_ENQUEUED,
    PUSH_NOTIFICATIONS_FAILED,
    PUSH_NOTIFICATIONS_SENT,
    track_push_latency,
)
from .models import PushToken
from .notifications import (
    DAILY_RECOMMENDATION_NOTIFICATION,
    NotificationPayload,
    NotificationType,
    build_daily_recommendation_payload,
)
from .push import PushNotificationError, get_push_client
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

_RETRY_BACKOFF_BASE = max(1, int(settings.push_retry_backoff_seconds))
_RETRY_BACKOFF_MAX = max(_RETRY_BACKOFF_BASE, int(settings.push_retry_backoff_max_seconds))
_MAX_RETRIES = settings.push_max_retries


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


@celery_app.task(name="app.tasks.schedule_daily_recommendations")
def schedule_daily_recommendations() -> int:
    logger.info("worker.daily_recommendations.schedule.start")
    with session_scope() as session:
        stmt = select(PushToken.id, PushToken.platform).where(PushToken.is_active.is_(True))
        rows = session.execute(stmt).all()

    enqueued = 0
    for push_token_id, platform in rows:
        send_push_notification.delay(
            push_token_id=push_token_id,
            notification_type=DAILY_RECOMMENDATION_NOTIFICATION,
            context=None,
        )
        PUSH_NOTIFICATIONS_ENQUEUED.labels(
            provider=settings.push_provider,
            platform=platform,
            notification_type=DAILY_RECOMMENDATION_NOTIFICATION,
        ).inc()
        enqueued += 1

    logger.info("worker.daily_recommendations.schedule.complete", enqueued=enqueued)
    return enqueued


@celery_app.task(
    bind=True,
    name="app.tasks.send_push_notification",
    autoretry_for=(PushNotificationError,),
    retry_backoff=_RETRY_BACKOFF_BASE,
    retry_backoff_max=_RETRY_BACKOFF_MAX,
    retry_jitter=True,
    retry_kwargs={"max_retries": _MAX_RETRIES},
)
def send_push_notification(
    self,
    push_token_id: int,
    notification_type: NotificationType,
    context: dict[str, Any] | None = None,
) -> None:
    logger.info(
        "worker.push.send.start",
        push_token_id=push_token_id,
        notification_type=notification_type,
        retries=self.request.retries,
    )

    with session_scope() as session:
        token = session.get(PushToken, push_token_id)
        if token is None:
            logger.info("worker.push.token_missing", push_token_id=push_token_id)
            return
        if not token.is_active:
            logger.info("worker.push.token_inactive", push_token_id=push_token_id)
            return
        payload = _build_notification_payload(notification_type, token, context or {})
        platform_label = token.platform
        token_value = token.token

    if payload is None:
        logger.warning(
            "worker.push.payload_missing",
            push_token_id=push_token_id,
            notification_type=notification_type,
        )
        return

    provider_label = settings.push_provider

    if self.request.retries > 0:
        PUSH_NOTIFICATION_RETRIES.labels(
            provider=provider_label,
            platform=platform_label,
            notification_type=notification_type,
        ).inc()

    push_client = get_push_client()
    with track_push_latency(provider_label, platform_label, notification_type):
        try:
            push_client.send(token_value, platform_label, payload.title, payload.body, payload.data)
        except PushNotificationError:
            PUSH_NOTIFICATIONS_FAILED.labels(
                provider=provider_label,
                platform=platform_label,
                notification_type=notification_type,
            ).inc()
            logger.warning(
                "worker.push.send.failed",
                push_token_id=push_token_id,
                notification_type=notification_type,
                retries=self.request.retries,
            )
            raise
        except Exception as exc:  # pragma: no cover - safety net
            PUSH_NOTIFICATIONS_FAILED.labels(
                provider=provider_label,
                platform=platform_label,
                notification_type=notification_type,
            ).inc()
            logger.exception(
                "worker.push.send.error",
                push_token_id=push_token_id,
                notification_type=notification_type,
            )
            raise PushNotificationError(str(exc)) from exc
        else:
            PUSH_NOTIFICATIONS_SENT.labels(
                provider=provider_label,
                platform=platform_label,
                notification_type=notification_type,
            ).inc()
            logger.info(
                "worker.push.send.succeeded",
                push_token_id=push_token_id,
                notification_type=notification_type,
            )


def _build_notification_payload(
    notification_type: NotificationType,
    token: PushToken,
    _context: dict[str, Any],
) -> NotificationPayload | None:
    if notification_type == DAILY_RECOMMENDATION_NOTIFICATION:
        return build_daily_recommendation_payload(token.user, token)

    logger.warning("worker.push.notification_type_unknown", notification_type=notification_type)
    return None
