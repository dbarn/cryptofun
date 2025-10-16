from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from .config import settings
from .models import PushToken, User

NotificationType = Literal["daily_recommendations"]
DAILY_RECOMMENDATION_NOTIFICATION: NotificationType = "daily_recommendations"


@dataclass(frozen=True)
class NotificationPayload:
    title: str
    body: str
    data: dict[str, str]


def build_daily_recommendation_payload(user: User, token: PushToken) -> NotificationPayload:
    deep_link = f"{settings.daily_recommendations_deep_link}?userId={user.id}"
    body = settings.daily_recommendations_notification_body.format(email=user.email)

    summary = "Tap to review today's curated crypto picks."
    data = {
        "deep_link": deep_link,
        "user_id": str(user.id),
        "notification_type": DAILY_RECOMMENDATION_NOTIFICATION,
        "token_id": str(token.id),
        "summary": summary,
    }

    return NotificationPayload(
        title=settings.daily_recommendations_notification_title,
        body=body,
        data=data,
    )
