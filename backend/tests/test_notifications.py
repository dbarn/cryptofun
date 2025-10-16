from __future__ import annotations

from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.config import settings
from app.db import get_engine, session_scope
from app.main import app
from app.models import Base, PushToken, User
from app.notifications import DAILY_RECOMMENDATION_NOTIFICATION
from app.push import InMemoryPushClient, get_push_client, reset_push_client
from app.worker import celery_app, schedule_daily_recommendations, send_push_notification

_ORIGINAL_PROVIDER = settings.push_provider


def setup_module() -> None:
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    settings.push_provider = "mock"
    reset_push_client()


def teardown_module() -> None:
    settings.push_provider = _ORIGINAL_PROVIDER
    engine = get_engine()
    Base.metadata.drop_all(bind=engine)
    reset_push_client()


def _reset_database() -> None:
    with session_scope() as session:
        session.execute(delete(PushToken))
        session.execute(delete(User))


def _configure_celery_eager() -> dict[str, Any]:
    previous = {
        "task_always_eager": celery_app.conf.task_always_eager,
        "task_eager_propagates": celery_app.conf.task_eager_propagates,
    }
    celery_app.conf.task_always_eager = True
    celery_app.conf.task_eager_propagates = True
    return previous


def _restore_celery_config(previous: dict[str, Any]) -> None:
    celery_app.conf.task_always_eager = previous["task_always_eager"]
    celery_app.conf.task_eager_propagates = previous["task_eager_propagates"]


def _get_mock_push_client() -> InMemoryPushClient:
    reset_push_client()
    client = get_push_client()
    assert isinstance(client, InMemoryPushClient)
    client.clear()
    return client


def test_register_and_update_push_token() -> None:
    _reset_database()
    client = TestClient(app)

    with session_scope() as session:
        user = User(email="alice@example.com")
        session.add(user)
        session.flush()
        user_id = user.id

    payload = {
        "user_id": user_id,
        "token": "token-123",
        "platform": "ios",
    }
    response = client.post("/api/push-tokens", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["token"] == payload["token"]
    assert data["platform"] == payload["platform"]
    assert data["user_id"] == user_id

    # Re-register the same token to ensure it updates instead of creating a duplicate.
    payload_update = {
        "user_id": user_id,
        "token": "token-123",
        "platform": "android",
        "device_name": "Pixel",
    }
    response = client.post("/api/push-tokens", json=payload_update)
    assert response.status_code == 201
    data = response.json()
    assert data["platform"] == "android"
    assert data["device_name"] == "Pixel"

    response = client.put(
        "/api/push-tokens/token-123",
        json={"device_name": "Pixel 8", "is_active": False},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["device_name"] == "Pixel 8"
    assert data["is_active"] is False

    with session_scope() as session:
        token = session.scalar(select(PushToken).where(PushToken.token == "token-123"))
        assert token is not None
        assert token.platform == "android"
        assert token.device_name == "Pixel 8"
        assert token.is_active is False


def test_schedule_daily_recommendations_sends_notifications() -> None:
    _reset_database()
    mock_client = _get_mock_push_client()

    with session_scope() as session:
        user = User(email="bob@example.com")
        session.add(user)
        session.flush()
        token = PushToken(user_id=user.id, token="daily-token", platform="ios")
        session.add(token)
        session.flush()
        user_id = user.id

    previous = _configure_celery_eager()
    try:
        result = schedule_daily_recommendations.delay()
        assert result.get(timeout=5) == 1
    finally:
        _restore_celery_config(previous)

    assert len(mock_client.messages) == 1
    message = mock_client.messages[0]
    assert message.token == "daily-token"
    assert message.platform == "ios"
    assert message.title == settings.daily_recommendations_notification_title
    assert message.data["notification_type"] == DAILY_RECOMMENDATION_NOTIFICATION
    assert message.data["deep_link"].endswith(f"userId={user_id}")
    assert "summary" in message.data


def test_send_push_notification_retries_on_failure() -> None:
    _reset_database()
    mock_client = _get_mock_push_client()

    with session_scope() as session:
        user = User(email="carol@example.com")
        session.add(user)
        session.flush()
        token = PushToken(user_id=user.id, token="retry-token", platform="android")
        session.add(token)
        session.flush()
        token_id = token.id

    mock_client.fail_for_token("retry-token", times=1)

    previous = _configure_celery_eager()
    try:
        result = send_push_notification.delay(
            push_token_id=token_id,
            notification_type=DAILY_RECOMMENDATION_NOTIFICATION,
            context=None,
        )
        assert result.get(timeout=5) is None
    finally:
        _restore_celery_config(previous)

    assert mock_client.attempts.get("retry-token") == 2
    assert len(mock_client.messages) == 1
