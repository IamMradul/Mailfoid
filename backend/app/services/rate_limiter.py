"""Rate-limiting service backed by Redis sliding-window counters."""

from __future__ import annotations

import redis.asyncio as aioredis

from app.core.config import settings


class RateLimitExceeded(Exception):
    """Raised when a rate limit is hit."""

    def __init__(self, message: str, retry_after: int = 60):
        super().__init__(message)
        self.retry_after = retry_after


async def check_user_rate_limit(
    redis: aioredis.Redis,
    user_id: str,
    is_admin: bool = False,
) -> None:
    """Enforce per-user search rate limit (sliding window, 1-hour bucket)."""
    if is_admin:
        limit = settings.SEARCH_RATE_LIMIT_ADMIN
    else:
        limit = settings.SEARCH_RATE_LIMIT_AUTH

    key = f"ratelimit:user:{user_id}"
    current = await redis.incr(key)
    if current == 1:
        await redis.expire(key, 3600)

    if current > limit:
        ttl = await redis.ttl(key)
        raise RateLimitExceeded(
            f"Rate limit exceeded. You can perform {limit} searches per hour.",
            retry_after=max(ttl, 1),
        )


async def check_target_rate_limit(
    redis: aioredis.Redis,
    email_hash: str,
) -> None:
    """Enforce per-target search rate limit (same searched-email hash across ALL users)."""
    limit = settings.TARGET_SEARCH_RATE_LIMIT
    key = f"ratelimit:target:{email_hash}"
    current = await redis.incr(key)
    if current == 1:
        await redis.expire(key, 3600)

    if current > limit:
        ttl = await redis.ttl(key)
        raise RateLimitExceeded(
            "This email address has been searched too many times recently. Please try again later.",
            retry_after=max(ttl, 1),
        )
