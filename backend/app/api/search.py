"""Search & profile endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.redis import get_redis
from app.models.profile import Evidence, Identity, Profile, SearchProfile
from app.models.search import Search, SearchStatus
from app.models.suppression import SuppressionRequest
from app.models.user import User
from app.schemas.search import (
    EvidenceResponse,
    IdentityResponse,
    ProfileDetailResponse,
    ProfileSummary,
    SearchHistoryItem,
    SearchHistoryResponse,
    SearchRequest,
    SearchResponse,
    SearchStatusResponse,
)
from app.services.email_utils import hash_email, normalize_email, validate_email_format
from app.services.rate_limiter import RateLimitExceeded, check_target_rate_limit, check_user_rate_limit
from app.workers.tasks import run_search_pipeline

router = APIRouter(prefix="/api/v1", tags=["search"])


# ── POST /search ─────────────────────────────────
@router.post("/search", response_model=SearchResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_search(
    body: SearchRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    """Create a new email search job.

    1. Validate email format
    2. Check suppression list
    3. Normalize + hash
    4. Enforce rate limits (per-user AND per-target)
    5. Check cache
    6. Enqueue Celery job
    """
    email = body.email.strip()

    # 1. Validate
    if not validate_email_format(email):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid email address format",
        )

    normalized = normalize_email(email)
    email_h = hash_email(email)

    # 2. Check suppression list (if enabled)
    if settings.SUPPRESSION_CHECK_ENABLED:
        result = await db.execute(
            select(SuppressionRequest).where(
                SuppressionRequest.email_hash == email_h,
                SuppressionRequest.verified_at.is_not(None),
            )
        )
        if result.scalar_one_or_none() is not None:
            # Return a neutral "no results" without revealing suppression
            search = Search(
                user_id=user.id,
                email_hash=email_h,
                normalized_email=normalized,
                status=SearchStatus.COMPLETED,
                completed_at=datetime.now(timezone.utc),
            )
            db.add(search)
            await db.flush()
            return SearchResponse(
                search_id=str(search.id),
                status="completed",
                message="No results available for this email address.",
            )

    # 3. Rate limits
    try:
        await check_user_rate_limit(redis, str(user.id), user.is_admin)
        await check_target_rate_limit(redis, email_h)
    except RateLimitExceeded as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e),
            headers={"Retry-After": str(e.retry_after)},
        )

    # 4. Check cache
    # cache_key = f"email-intelligence:{email_h}"
    # cached = await redis.get(cache_key)
    # if cached:
    #     import json
    #     cached_data = json.loads(cached)
    #     profile_id = cached_data.get("profile_id")
    #
    #     # Create search record
    #     search = Search(
    #         user_id=user.id,
    #         email_hash=email_h,
    #         normalized_email=normalized,
    #         status=SearchStatus.COMPLETED,
    #         completed_at=datetime.now(timezone.utc),
    #     )
    #     db.add(search)
    #     await db.flush()
    #
    #     # Link profile
    #     sp = SearchProfile(
    #         search_id=search.id,
    #         profile_id=uuid.UUID(profile_id),
    #         user_id=user.id,
    #     )
    #     db.add(sp)
    #
    #     return SearchResponse(
    #         search_id=str(search.id),
    #         status="completed",
    #         message="Results found in cache.",
    #     )

    # 5. Create search record and enqueue
    search = Search(
        user_id=user.id,
        email_hash=email_h,
        normalized_email=normalized,
        status=SearchStatus.QUEUED,
    )
    db.add(search)
    await db.flush()

    # Enqueue Celery task
    run_search_pipeline.delay(str(search.id), normalized)

    return SearchResponse(
        search_id=str(search.id),
        status="queued",
        message="Search job created. Poll status for updates.",
    )


# ── GET /search/{search_id} ─────────────────────
@router.get("/search/{search_id}", response_model=SearchStatusResponse)
async def get_search_status(
    search_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the status of a search, including any linked profiles."""
    result = await db.execute(
        select(Search)
        .where(Search.id == uuid.UUID(search_id), Search.user_id == user.id)
    )
    search = result.scalar_one_or_none()
    if search is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Search not found",
        )

    # Fetch linked profiles
    profiles_result = await db.execute(
        select(Profile)
        .join(SearchProfile, SearchProfile.profile_id == Profile.id)
        .where(SearchProfile.search_id == search.id, SearchProfile.user_id == user.id)
    )
    profiles = profiles_result.scalars().all()

    profile_summaries = [
        ProfileSummary(
            id=str(p.id),
            name=p.name,
            company=p.company,
            job_title=p.job_title,
            location=p.location,
            confidence=p.confidence,
            identity_count=len(p.identities) if p.identities else 0,
            evidence_count=len(p.evidence) if p.evidence else 0,
        )
        for p in profiles
    ]

    return SearchStatusResponse(
        search_id=str(search.id),
        status=search.status.value if isinstance(search.status, SearchStatus) else search.status,
        error_message=search.error_message,
        created_at=search.created_at,
        completed_at=search.completed_at,
        profiles=profile_summaries,
    )


# ── GET /profile/{profile_id} ───────────────────
@router.get("/profile/{profile_id}", response_model=ProfileDetailResponse)
async def get_profile(
    profile_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a profile's full detail — authorized via search_profiles join."""
    # Authorization: user must have a search_profiles row for this profile
    auth_result = await db.execute(
        select(SearchProfile).where(
            SearchProfile.profile_id == uuid.UUID(profile_id),
            SearchProfile.user_id == user.id,
        )
    )
    if auth_result.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )

    # Fetch profile with relationships
    result = await db.execute(
        select(Profile)
        .options(selectinload(Profile.identities), selectinload(Profile.evidence))
        .where(Profile.id == uuid.UUID(profile_id))
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )

    return ProfileDetailResponse(
        id=str(profile.id),
        name=profile.name,
        company=profile.company,
        job_title=profile.job_title,
        location=profile.location,
        bio=profile.bio,
        avatar_url=profile.avatar_url,
        confidence=profile.confidence,
        confidence_signals=profile.confidence_signals,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
        identities=[
            IdentityResponse(
                id=str(i.id),
                platform=i.platform,
                username=i.username,
                profile_url=i.profile_url,
                display_name=i.display_name,
                bio=i.bio,
                avatar_url=i.avatar_url,
                confidence=i.confidence,
                raw_data=i.raw_data,
            )
            for i in profile.identities
        ],
        evidence=[
            EvidenceResponse(
                id=str(e.id),
                type=e.type,
                field=e.field,
                value=e.value,
                source_platform=e.source_platform,
                source_url=e.source_url,
                confidence=e.confidence,
                collected_at=e.collected_at,
                is_latest=e.is_latest,
            )
            for e in profile.evidence
            if e.is_latest
        ],
    )


# ── GET /search/history ─────────────────────────
@router.get("/search/history", response_model=SearchHistoryResponse)
async def get_search_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get paginated search history for the current user."""
    # Count total
    count_q = select(func.count(Search.id)).where(Search.user_id == user.id)
    total = (await db.execute(count_q)).scalar() or 0

    # Fetch page
    offset = (page - 1) * page_size
    result = await db.execute(
        select(Search)
        .where(Search.user_id == user.id)
        .order_by(Search.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    searches = result.scalars().all()

    items = []
    for s in searches:
        # Count linked profiles
        pc = await db.execute(
            select(func.count(SearchProfile.id)).where(SearchProfile.search_id == s.id)
        )
        profile_count = pc.scalar() or 0

        items.append(SearchHistoryItem(
            search_id=str(s.id),
            email_hash=s.email_hash,
            status=s.status.value if isinstance(s.status, SearchStatus) else s.status,
            created_at=s.created_at,
            completed_at=s.completed_at,
            profile_count=profile_count,
        ))

    return SearchHistoryResponse(
        searches=items,
        total=total,
        page=page,
        page_size=page_size,
    )
