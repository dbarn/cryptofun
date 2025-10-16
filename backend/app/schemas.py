from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, EmailStr, field_validator


class UserCreate(BaseModel):
    email: EmailStr


class UserRead(BaseModel):
    id: int
    email: EmailStr
    created_at: datetime

    class Config:
        from_attributes = True


class PushTokenBase(BaseModel):
    token: str
    platform: str
    device_name: str | None = None

    @field_validator("token")
    @classmethod
    def validate_token(cls, value: str) -> str:
        token = value.strip()
        if not token:
            raise ValueError("token must not be blank")
        return token

    @field_validator("platform")
    @classmethod
    def validate_platform(cls, value: str) -> str:
        platform = value.strip().lower()
        if not platform:
            raise ValueError("platform must not be blank")
        return platform


class PushTokenCreate(PushTokenBase):
    user_id: int


class PushTokenUpdate(BaseModel):
    device_name: str | None = None
    is_active: bool | None = None


class PushTokenRead(PushTokenBase):
    id: int
    user_id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
