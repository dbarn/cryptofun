from __future__ import annotations

import json
import threading
from dataclasses import dataclass
from functools import lru_cache
from typing import Any, Protocol

from firebase_admin import credentials, get_app, initialize_app, messaging
from firebase_admin.exceptions import FirebaseError

from .config import settings
from .logging_config import get_logger

logger = get_logger("push")


class PushNotificationError(Exception):
    """Raised when a push notification fails to be delivered."""


class PushClient(Protocol):
    def send(
        self,
        token: str,
        platform: str,
        title: str,
        body: str,
        data: dict[str, str] | None = None,
    ) -> None:
        ...


@dataclass
class RecordedMessage:
    token: str
    platform: str
    title: str
    body: str
    data: dict[str, str]


class InMemoryPushClient:
    """In-memory push implementation used for development and tests."""

    def __init__(self) -> None:
        self.messages: list[RecordedMessage] = []
        self._failures: dict[str, int] = {}
        self.attempts: dict[str, int] = {}
        self._lock = threading.Lock()

    def clear(self) -> None:
        with self._lock:
            self.messages.clear()
            self._failures.clear()
            self.attempts.clear()

    def fail_for_token(self, token: str, times: int = 1) -> None:
        with self._lock:
            self._failures[token] = times

    def send(
        self,
        token: str,
        platform: str,
        title: str,
        body: str,
        data: dict[str, str] | None = None,
    ) -> None:
        with self._lock:
            self.attempts[token] = self.attempts.get(token, 0) + 1
            remaining_failures = self._failures.get(token, 0)
            if remaining_failures > 0:
                self._failures[token] = remaining_failures - 1
                logger.info("push.mock.failed", token=token, remaining=self._failures[token])
                raise PushNotificationError("Simulated push failure")

            payload = RecordedMessage(token, platform, title, body, dict(data or {}))
            self.messages.append(payload)
            logger.info("push.mock.sent", token=token, platform=platform)


class FirebasePushClient:
    _initialised = False
    _lock = threading.Lock()

    def __init__(self) -> None:
        self._ensure_initialised()

    @classmethod
    def _ensure_initialised(cls) -> None:
        with cls._lock:
            if cls._initialised:
                return

            credentials_source = _resolve_credentials()
            options: dict[str, Any] | None = None
            if settings.firebase_project_id:
                options = {"projectId": settings.firebase_project_id}

            try:
                get_app()
            except ValueError:
                initialize_app(credentials_source, options or None)

            cls._initialised = True
            logger.info("push.firebase.initialised", project_id=settings.firebase_project_id)

    def send(
        self,
        token: str,
        platform: str,
        title: str,
        body: str,
        data: dict[str, str] | None = None,
    ) -> None:
        message = messaging.Message(
            token=token,
            notification=messaging.Notification(title=title, body=body),
            data={key: str(value) for key, value in (data or {}).items()},
        )
        try:
            messaging.send(message)
            logger.info("push.firebase.sent", platform=platform)
        except FirebaseError as exc:  # pragma: no cover - dependent on firebase sdk
            logger.warning("push.firebase.failed", error=str(exc), platform=platform)
            raise PushNotificationError(str(exc)) from exc
        except Exception as exc:  # pragma: no cover - safety net
            logger.exception("push.firebase.exception", platform=platform)
            raise PushNotificationError(str(exc)) from exc


def _resolve_credentials() -> credentials.Certificate:
    if settings.firebase_credentials_json:
        try:
            payload = json.loads(settings.firebase_credentials_json)
        except json.JSONDecodeError as exc:
            raise PushNotificationError("Invalid Firebase credentials JSON") from exc
        return credentials.Certificate(payload)

    if settings.firebase_credentials_path:
        return credentials.Certificate(settings.firebase_credentials_path)

    raise PushNotificationError("Firebase credentials are not configured")


@lru_cache(maxsize=1)
def _create_push_client(provider: str) -> PushClient:
    provider_normalised = provider.lower()
    if provider_normalised == "fcm":
        try:
            return FirebasePushClient()
        except Exception as exc:  # pragma: no cover - configuration dependent
            logger.error("push.firebase.initialisation_failed", error=str(exc))
            return InMemoryPushClient()
    return InMemoryPushClient()


_client_override: PushClient | None = None
_client_lock = threading.Lock()


def get_push_client() -> PushClient:
    global _client_override
    with _client_lock:
        if _client_override is not None:
            return _client_override
    return _create_push_client(settings.push_provider)


def set_push_client_override(client: PushClient | None) -> None:
    global _client_override
    with _client_lock:
        _client_override = client


def reset_push_client() -> None:
    set_push_client_override(None)
    _create_push_client.cache_clear()


__all__ = [
    "FirebasePushClient",
    "InMemoryPushClient",
    "PushClient",
    "PushNotificationError",
    "RecordedMessage",
    "get_push_client",
    "reset_push_client",
    "set_push_client_override",
]
