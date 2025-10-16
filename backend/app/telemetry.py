from __future__ import annotations

import logging

import sentry_sdk
from sentry_sdk.integrations.celery import CeleryIntegration
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.logging import LoggingIntegration

from .config import Settings


def init_sentry(
    settings: Settings,
    *,
    include_fastapi: bool = True,
    include_celery: bool = False,
) -> None:
    dsn = (settings.sentry_dsn or "").strip()
    if not dsn:
        return

    sentry_logging = LoggingIntegration(
        level=getattr(logging, settings.log_level.upper(), logging.INFO),
        event_level=logging.ERROR,
    )

    integrations = [sentry_logging]
    if include_fastapi:
        integrations.append(FastApiIntegration())
    if include_celery:
        integrations.append(CeleryIntegration())

    sentry_sdk.init(
        dsn=dsn,
        environment=settings.environment,
        release=settings.release or settings.commit_sha,
        integrations=integrations,
        enable_tracing=True,
        traces_sample_rate=0.2,
    )
