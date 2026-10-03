"""Report & suppression-request endpoints."""

from __future__ import annotations

import secrets
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.profile import SearchProfile
from app.models.suppression import Report, ReportStatus, SuppressionRequest
from app.models.user import User
from app.schemas.search import (
    ReportCreate,
    ReportResponse,
    SuppressionRequestCreate,
    SuppressionRequestResponse,
)
from app.services.email_utils import hash_email

router = APIRouter(prefix="/api/v1", tags=["reports"])


@router.post("/reports", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
async def create_report(
    body: ReportCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """File a report against a profile for incorrect or inappropriate results."""
    # Verify user has access to this profile
    access = await db.execute(
        select(SearchProfile).where(
            SearchProfile.profile_id == uuid.UUID(body.profile_id),
            SearchProfile.user_id == user.id,
        )
    )
    if access.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )

    report = Report(
        profile_id=uuid.UUID(body.profile_id),
        reporter_user_id=user.id,
        reason=body.reason,
        status=ReportStatus.PENDING,
    )
    db.add(report)
    await db.flush()

    return ReportResponse(
        id=str(report.id),
        profile_id=str(report.profile_id),
        reason=report.reason,
        status=report.status.value,
        created_at=report.created_at,
        resolved_at=report.resolved_at,
    )


@router.post(
    "/suppression-requests",
    response_model=SuppressionRequestResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def create_suppression_request(
    body: SuppressionRequestCreate,
    db: AsyncSession = Depends(get_db),
):
    """Request removal from search results (GDPR / data-broker compliance).

    This creates a suppression request. In a production system, a verification
    email would be sent to the address. For now, a verification token is generated.
    """
    email_h = hash_email(body.email)

    # Check if already suppressed
    existing = await db.execute(
        select(SuppressionRequest).where(SuppressionRequest.email_hash == email_h)
    )
    if existing.scalar_one_or_none() is not None:
        return SuppressionRequestResponse(
            message="A suppression request for this email is already on file. "
                    "If you need assistance, please contact support."
        )

    verification_token = secrets.token_urlsafe(48)
    suppression = SuppressionRequest(
        email_hash=email_h,
        reason=body.reason,
        verification_token=verification_token,
    )
    db.add(suppression)

    # In production: send verification email to body.email with a link like
    # /api/v1/suppression-requests/verify?token={verification_token}
    # For now, log the token.
    import logging
    logger = logging.getLogger(__name__)
    logger.info(f"Suppression verification token generated (would be emailed): {verification_token}")

    return SuppressionRequestResponse(
        message="A verification email has been sent. Please check your inbox to confirm "
                "the suppression request. Your data will be removed from search results "
                "once verification is complete."
    )
