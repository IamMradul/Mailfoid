"""Admin dashboard API endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.redis import get_redis
from app.models.profile import Evidence, SearchProfile
from app.models.search import Search, SearchStatus
from app.models.suppression import Report, ReportStatus
from app.models.user import User

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


def _require_admin(user: User) -> None:
    if not user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )


@router.get("/stats")
async def get_dashboard_stats(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    """Admin dashboard stats: totals, averages, collector health."""
    _require_admin(user)

    # Total searches
    total_searches = (await db.execute(select(func.count(Search.id)))).scalar() or 0

    # By status
    status_counts = {}
    for s in SearchStatus:
        count = (await db.execute(
            select(func.count(Search.id)).where(Search.status == s)
        )).scalar() or 0
        status_counts[s.value] = count

    # Average search time (completed only)
    avg_time_result = await db.execute(
        select(func.avg(
            func.extract("epoch", Search.completed_at) - func.extract("epoch", Search.created_at)
        )).where(
            Search.status.in_([SearchStatus.COMPLETED, SearchStatus.PARTIAL]),
            Search.completed_at.is_not(None),
        )
    )
    avg_search_time = avg_time_result.scalar()
    avg_search_time = round(float(avg_search_time), 2) if avg_search_time else None

    # Evidence by source platform
    evidence_by_platform = {}
    ev_result = await db.execute(
        select(Evidence.source_platform, func.count(Evidence.id))
        .group_by(Evidence.source_platform)
    )
    for platform, count in ev_result.all():
        evidence_by_platform[platform] = count

    # Pending reports
    pending_reports = (await db.execute(
        select(func.count(Report.id)).where(Report.status == ReportStatus.PENDING)
    )).scalar() or 0

    # Total users
    total_users = (await db.execute(select(func.count(User.id)))).scalar() or 0

    # Cache stats (approximate)
    cache_info = None
    try:
        cache_keys = await redis.keys("email-intelligence:*")
        cache_info = {"cached_entries": len(cache_keys) if cache_keys else 0}
    except Exception:
        cache_info = {"cached_entries": "unavailable"}

    # Collector health (basic — based on recent results)
    collector_health = {}
    for platform_name in ["github", "domain"]:
        recent_evidence = (await db.execute(
            select(func.count(Evidence.id)).where(
                Evidence.source_platform == platform_name,
                Evidence.is_latest == True,
            )
        )).scalar() or 0
        collector_health[platform_name] = {
            "status": "operational" if recent_evidence > 0 else "unknown",
            "total_evidence": recent_evidence,
        }

    return {
        "total_searches": total_searches,
        "status_counts": status_counts,
        "avg_search_time_seconds": avg_search_time,
        "total_users": total_users,
        "evidence_by_platform": evidence_by_platform,
        "collector_health": collector_health,
        "pending_reports": pending_reports,
        "cache": cache_info,
    }


@router.get("/reports")
async def get_reports(
    status_filter: str | None = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the report review queue."""
    _require_admin(user)

    query = select(Report).order_by(Report.created_at.desc())
    count_query = select(func.count(Report.id))

    if status_filter:
        try:
            rs = ReportStatus(status_filter)
            query = query.where(Report.status == rs)
            count_query = count_query.where(Report.status == rs)
        except ValueError:
            pass

    total = (await db.execute(count_query)).scalar() or 0
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    reports = result.scalars().all()

    return {
        "reports": [
            {
                "id": str(r.id),
                "profile_id": str(r.profile_id),
                "reporter_user_id": str(r.reporter_user_id),
                "reason": r.reason,
                "status": r.status.value if isinstance(r.status, ReportStatus) else r.status,
                "created_at": r.created_at.isoformat(),
                "resolved_at": r.resolved_at.isoformat() if r.resolved_at else None,
            }
            for r in reports
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.patch("/reports/{report_id}")
async def update_report_status(
    report_id: str,
    new_status: str = Query(..., alias="status"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a report's status (admin only)."""
    _require_admin(user)

    report = await db.get(Report, uuid.UUID(report_id))
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")

    try:
        rs = ReportStatus(new_status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {new_status}")

    report.status = rs
    if rs in (ReportStatus.RESOLVED, ReportStatus.DISMISSED):
        report.resolved_at = datetime.now(timezone.utc)

    return {"id": str(report.id), "status": rs.value}
