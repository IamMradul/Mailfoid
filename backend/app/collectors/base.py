"""Base collector interface."""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger(__name__)


@dataclass
class CollectedEvidence:
    """A single piece of evidence collected from a public source."""
    field: str  # e.g., "name", "company", "username"
    value: str
    type: str  # e.g., "profile_field", "domain_record", "api_response"
    source_platform: str  # e.g., "github", "domain_whois"
    source_url: str | None = None
    confidence: float = 0.0
    collected_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    raw_data: dict[str, Any] | None = None


@dataclass
class CollectorResult:
    """Result from a single collector run."""
    collector_name: str
    status: str  # "success", "unavailable", "error", "no_results"
    evidence: list[CollectedEvidence] = field(default_factory=list)
    error_message: str | None = None
    duration_ms: float = 0.0


class BaseCollector:
    """Abstract base class for all evidence collectors.

    Each collector:
    - Takes a normalized email address
    - Queries ONLY permitted public sources/APIs
    - Returns structured evidence with source URL + timestamp
    - Never fabricates data
    - Fails gracefully with an 'unavailable' status
    """

    name: str = "base"
    platform: str = "unknown"

    async def collect(self, email: str) -> CollectorResult:
        """Collect evidence for the given email address.

        Subclasses must override this method.
        """
        raise NotImplementedError

    def _make_result(
        self,
        status: str,
        evidence: list[CollectedEvidence] | None = None,
        error_message: str | None = None,
        duration_ms: float = 0.0,
    ) -> CollectorResult:
        return CollectorResult(
            collector_name=self.name,
            status=status,
            evidence=evidence or [],
            error_message=error_message,
            duration_ms=duration_ms,
        )
