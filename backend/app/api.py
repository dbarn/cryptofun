from __future__ import annotations

from typing import Iterator

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .db import session_scope
from .models import PushToken, User
from .schemas import (
    PushTokenCreate,
    PushTokenRead,
    PushTokenUpdate,
    UserCreate,
    UserRead,
)

router = APIRouter(prefix="/api")


def get_db() -> Iterator[Session]:
    with session_scope() as session:
        yield session


@router.get("/users", response_model=list[UserRead], tags=["users"])
def list_users(limit: int = 50, db: Session = Depends(get_db)) -> list[UserRead]:
    stmt = select(User).limit(limit)
    users = db.scalars(stmt).all()
    return [UserRead.model_validate(user) for user in users]


@router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED, tags=["users"])
def create_user(payload: UserCreate, db: Session = Depends(get_db)) -> UserRead:
    user = User(email=payload.email)
    db.add(user)
    try:
        db.flush()
    except IntegrityError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists") from exc

    db.refresh(user)
    return UserRead.model_validate(user)


@router.post(
    "/push-tokens",
    response_model=PushTokenRead,
    status_code=status.HTTP_201_CREATED,
    tags=["push-notifications"],
)
def register_push_token(payload: PushTokenCreate, db: Session = Depends(get_db)) -> PushTokenRead:
    user = db.get(User, payload.user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    token_value = payload.token.strip()
    platform = payload.platform.strip().lower()

    stmt = select(PushToken).where(PushToken.token == token_value)
    existing = db.scalars(stmt).first()

    if existing:
        existing.user_id = payload.user_id
        existing.platform = platform
        existing.device_name = payload.device_name
        existing.is_active = True
        db.add(existing)
        db.flush()
        db.refresh(existing)
        return PushTokenRead.model_validate(existing)

    push_token = PushToken(
        user_id=payload.user_id,
        token=token_value,
        platform=platform,
        device_name=payload.device_name,
    )
    db.add(push_token)
    db.flush()
    db.refresh(push_token)
    return PushTokenRead.model_validate(push_token)


@router.put("/push-tokens/{token}", response_model=PushTokenRead, tags=["push-notifications"])
def update_push_token(token: str, payload: PushTokenUpdate, db: Session = Depends(get_db)) -> PushTokenRead:
    token_value = token.strip()
    stmt = select(PushToken).where(PushToken.token == token_value)
    existing = db.scalars(stmt).first()
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Push token not found")

    if payload.device_name is not None:
        existing.device_name = payload.device_name
    if payload.is_active is not None:
        existing.is_active = payload.is_active

    db.add(existing)
    db.flush()
    db.refresh(existing)
    return PushTokenRead.model_validate(existing)
