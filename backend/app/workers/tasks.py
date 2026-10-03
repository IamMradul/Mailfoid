"""Celery tasks — the full search pipeline.

Task chain: normalize_email → check_cache → collect_sources (parallel)
            → resolve_identities → calculate_confidence → save_results.

Every step is logged with the search_id for traceability.
"""

from __future__ import annotations

import asyncio
import json
import logging
import uuid
from datetime import datetime, timezone

import redis as sync_redis
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.collectors.base import CollectedEvidence, CollectorResult
from app.collectors.domain import DomainCollector
from app.collectors.github import GitHubCollector
from app.collectors.username import UsernameCollector
from app.collectors.osint import OsintCollector
from app.core.config import settings
from app.models.profile import Evidence, Identity, Profile, SearchProfile
from app.models.search import Search, SearchStatus
from app.services.email_utils import hash_email, normalize_email
from app.services.identity_resolver import IdentityResolver
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)

# Synchronous engine for Celery tasks
sync_engine = create_engine(settings.DATABASE_URL_SYNC, pool_pre_ping=True)
SyncSession = sessionmaker(bind=sync_engine)

# Redis client for caching
redis_client = sync_redis.from_url(settings.REDIS_URL, decode_responses=True)

# Collector registry
COLLECTORS = [
    GitHubCollector(),
    DomainCollector(),
    UsernameCollector(),
    OsintCollector(),
]


def _update_search_status(
    session: Session,
    search_id: str,
    status: SearchStatus,
    error_message: str | None = None,
) -> None:
    """Update a search record's status."""
    search = session.get(Search, uuid.UUID(search_id))
    if search:
        search.status = status
        if error_message:
            search.error_message = error_message
        if status in (SearchStatus.COMPLETED, SearchStatus.FAILED, SearchStatus.PARTIAL):
            search.completed_at = datetime.now(timezone.utc)
        session.commit()
        logger.info(f"[search:{search_id}] Status → {status.value}")


@celery_app.task(bind=True, name="run_search_pipeline")
def run_search_pipeline(self, search_id: str, email: str) -> dict:
    """Main search pipeline task.

    This is the entry point called when a new search is enqueued.
    It runs the full collection → resolution → scoring pipeline.
    """
    logger.info(f"[search:{search_id}] Starting pipeline for email")

    with SyncSession() as session:
        try:
            # Step 1: Validate & normalize
            _update_search_status(session, search_id, SearchStatus.VALIDATING)
            normalized = normalize_email(email)
            email_h = hash_email(email)
            logger.info(f"[search:{search_id}] Email normalized")

            # Step 2: Check cache
            _update_search_status(session, search_id, SearchStatus.CHECKING_CACHE)
            cache_key = f"email-intelligence:{email_h}"
            cached = redis_client.get(cache_key)

            # if cached:
            #     logger.info(f"[search:{search_id}] Cache hit")
            #     cached_data = json.loads(cached)
            #     _link_cached_profile(session, search_id, cached_data["profile_id"])
            #     _update_search_status(session, search_id, SearchStatus.COMPLETED)
            #     return {"status": "completed", "source": "cache", "profile_id": cached_data["profile_id"]}

            # Step 3: Collect from all sources in parallel
            _update_search_status(session, search_id, SearchStatus.COLLECTING)
            results = _run_collectors(normalized)
            logger.info(f"[search:{search_id}] Collection complete: {len(results)} collector(s)")

            # Step 4: Resolve identities
            _update_search_status(session, search_id, SearchStatus.RESOLVING)
            all_evidence = []
            for result in results:
                for ev in result.evidence:
                    all_evidence.append({
                        "field": ev.field,
                        "value": ev.value,
                        "type": ev.type,
                        "source_platform": ev.source_platform,
                        "source_url": ev.source_url,
                        "confidence": ev.confidence,
                        "collected_at": ev.collected_at.isoformat(),
                        "raw_data": ev.raw_data,
                    })

            resolver = IdentityResolver()
            resolved = resolver.resolve(all_evidence)

            # Step 5: Calculate confidence (already done in resolver)
            _update_search_status(session, search_id, SearchStatus.SCORING)

            # Step 6: Save results
            profile = Profile(
                email_hash=email_h,
                name=resolved.name,
                company=resolved.company,
                job_title=resolved.job_title,
                location=resolved.location,
                bio=resolved.bio,
                avatar_url=resolved.avatar_url,
                confidence=resolved.confidence,
                confidence_signals={"signals": resolved.to_signals_dict()},
            )
            session.add(profile)
            session.flush()

            # Save identities (per collector)
            for result in results:
                if result.status == "success" and result.evidence:
                    identity = Identity(
                        profile_id=profile.id,
                        platform=result.collector_name,
                        username=_get_evidence_value(result.evidence, "username"),
                        profile_url=_get_evidence_value(result.evidence, "source_url_identity"),
                        display_name=_get_evidence_value(result.evidence, "name"),
                        bio=_get_evidence_value(result.evidence, "bio"),
                        avatar_url=_get_evidence_value(result.evidence, "avatar_url"),
                        confidence=max((ev.confidence for ev in result.evidence), default=0),
                        raw_data={"collector_status": result.status, "duration_ms": result.duration_ms},
                    )
                    # Use source_url from the first evidence as profile_url
                    if not identity.profile_url:
                        for ev in result.evidence:
                            if ev.source_url:
                                identity.profile_url = ev.source_url
                                break
                    session.add(identity)

            # Save all evidence records
            for ev_dict in all_evidence:
                evidence_record = Evidence(
                    profile_id=profile.id,
                    type=ev_dict["type"],
                    field=ev_dict["field"],
                    value=ev_dict["value"],
                    source_platform=ev_dict["source_platform"],
                    source_url=ev_dict.get("source_url"),
                    confidence=ev_dict["confidence"],
                    collected_at=datetime.fromisoformat(ev_dict["collected_at"]),
                    is_latest=True,
                )
                session.add(evidence_record)

            # Link profile to search (for user-scoped access)
            search = session.get(Search, uuid.UUID(search_id))
            search_profile = SearchProfile(
                search_id=uuid.UUID(search_id),
                profile_id=profile.id,
                user_id=search.user_id,
            )
            session.add(search_profile)

            # Determine final status
            any_success = any(r.status == "success" for r in results)
            any_failure = any(r.status in ("unavailable", "error") for r in results)

            if any_success and any_failure:
                final_status = SearchStatus.PARTIAL
            elif any_success:
                final_status = SearchStatus.COMPLETED
            else:
                final_status = SearchStatus.FAILED

            _update_search_status(session, search_id, final_status)

            # Cache the result
            cache_data = json.dumps({"profile_id": str(profile.id)})
            redis_client.setex(cache_key, settings.CACHE_TTL, cache_data)

            session.commit()
            logger.info(f"[search:{search_id}] Pipeline complete → {final_status.value}")

            return {
                "status": final_status.value,
                "profile_id": str(profile.id),
                "evidence_count": len(all_evidence),
                "collector_results": [
                    {"name": r.collector_name, "status": r.status, "count": len(r.evidence)}
                    for r in results
                ],
            }

        except Exception as e:
            logger.error(f"[search:{search_id}] Pipeline failed: {e}", exc_info=True)
            _update_search_status(session, search_id, SearchStatus.FAILED, str(e))
            session.commit()
            raise


def _run_collectors(email: str) -> list[CollectorResult]:
    """Run all collectors, using asyncio to parallelize."""
    async def _gather():
        import asyncio
        tasks = [collector.collect(email) for collector in COLLECTORS]
        return await asyncio.gather(*tasks, return_exceptions=True)

    loop = asyncio.new_event_loop()
    try:
        raw_results = loop.run_until_complete(_gather())
    finally:
        loop.close()

    results: list[CollectorResult] = []
    for i, result in enumerate(raw_results):
        if isinstance(result, Exception):
            logger.error(f"Collector {COLLECTORS[i].name} raised: {result}")
            results.append(CollectorResult(
                collector_name=COLLECTORS[i].name,
                status="error",
                error_message=str(result),
            ))
        else:
            results.append(result)

    return results


def _link_cached_profile(session: Session, search_id: str, profile_id: str) -> None:
    """Link an existing cached profile to a new search."""
    search = session.get(Search, uuid.UUID(search_id))
    if search:
        sp = SearchProfile(
            search_id=uuid.UUID(search_id),
            profile_id=uuid.UUID(profile_id),
            user_id=search.user_id,
        )
        session.add(sp)
        session.commit()


def _get_evidence_value(evidence_list: list[CollectedEvidence], field: str) -> str | None:
    """Get the value of the first evidence item matching a field name."""
    for ev in evidence_list:
        if ev.field == field:
            return ev.value
    return None
