"""Application configuration loaded from environment variables."""

from __future__ import annotations

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Central configuration — every knob comes from an env var."""

    # ── Database ──────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@db:5432/email_intelligence"
    DATABASE_URL_SYNC: str = "postgresql://postgres:postgres@db:5432/email_intelligence"

    # ── Redis ─────────────────────────────────────
    REDIS_URL: str = "redis://redis:6379/0"

    # ── Auth ──────────────────────────────────────
    JWT_SECRET: str = "change-me-to-a-random-secret-at-least-32-chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 60

    # ── API Keys ──────────────────────────────────
    GITHUB_TOKEN: str = ""

    # ── Rate Limiting ─────────────────────────────
    SEARCH_RATE_LIMIT_FREE: int = 5
    SEARCH_RATE_LIMIT_AUTH: int = 20
    SEARCH_RATE_LIMIT_ADMIN: int = 100
    TARGET_SEARCH_RATE_LIMIT: int = 10

    # ── Cache ─────────────────────────────────────
    CACHE_TTL: int = 3600  # seconds

    # ── Data Retention ────────────────────────────
    EVIDENCE_RETENTION_DAYS: int = 90

    # ── Suppression ───────────────────────────────
    SUPPRESSION_CHECK_ENABLED: bool = True

    # ── Observability ─────────────────────────────
    SENTRY_DSN: str = ""
    LOG_LEVEL: str = "INFO"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
