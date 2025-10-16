from __future__ import annotations

from typing import Iterator

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .db import session_scope
from .models import User
from .schemas import UserCreate, UserRead

router = APIRouter(prefix="/api", tags=["users"])


def get_db() -> Iterator[Session]:
    with session_scope() as session:
        yield session


@router.get("/users", response_model=list[UserRead])
def list_users(limit: int = 50, db: Session = Depends(get_db)) -> list[UserRead]:
    stmt = select(User).limit(limit)
    users = db.scalars(stmt).all()
    return [UserRead.model_validate(user) for user in users]


@router.post("/users", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db)) -> UserRead:
    user = User(email=payload.email)
    db.add(user)
    try:
        db.flush()
    except IntegrityError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists") from exc

    db.refresh(user)
    return UserRead.model_validate(user)
