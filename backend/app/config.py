from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict


def _load_local_env() -> None:
    """Load a local .env file if one exists at the project root."""
    project_root = Path(__file__).resolve().parents[2]
    env_file = project_root / ".env"
    if env_file.exists():
        load_dotenv(env_file)


_load_local_env()


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=None, case_sensitive=False, extra="ignore")

    app_name: str = "Acme Backend"
    environment: str = "development"
    log_level: str = "INFO"

    database_url: str = "sqlite:///./app.db"
    redis_url: str = "redis://localhost:6379/0"

    sentry_dsn: str | None = None
    release: str | None = None
    commit_sha: str | None = None

    metrics_namespace: str = "backend"
    request_timeout_seconds: float = 15.0
    enable_db_healthcheck: bool = True
    enable_redis_healthcheck: bool = False

    class Config:
        validate_default = True


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]


settings = get_settings()
