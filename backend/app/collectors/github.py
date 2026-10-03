"""GitHub public API collector.

Uses the GitHub Search API to find users by email. This uses only the
public, unauthenticated (or token-authenticated) API and respects rate limits.
"""

from __future__ import annotations

import logging
import time

import httpx

from app.collectors.base import BaseCollector, CollectedEvidence, CollectorResult
from app.core.config import settings

logger = logging.getLogger(__name__)


class GitHubCollector(BaseCollector):
    name = "github"
    platform = "github"

    SEARCH_URL = "https://api.github.com/search/users"
    USER_URL = "https://api.github.com/users/{username}"

    async def collect(self, email: str) -> CollectorResult:
        start = time.monotonic()
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "EmailIntelligence/1.0",
        }
        if settings.GITHUB_TOKEN:
            headers["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                # Step 1: Search users by email
                resp = await client.get(
                    self.SEARCH_URL,
                    params={"q": f"{email} in:email"},
                    headers=headers,
                )

                if resp.status_code == 403:
                    duration = (time.monotonic() - start) * 1000
                    logger.warning("GitHub API rate limit hit")
                    return self._make_result(
                        "unavailable",
                        error_message="GitHub API rate limit exceeded",
                        duration_ms=duration,
                    )

                if resp.status_code != 200:
                    duration = (time.monotonic() - start) * 1000
                    return self._make_result(
                        "unavailable",
                        error_message=f"GitHub API returned {resp.status_code}",
                        duration_ms=duration,
                    )

                data = resp.json()
                items = data.get("items", [])

                if not items:
                    duration = (time.monotonic() - start) * 1000
                    return self._make_result("no_results", duration_ms=duration)

                # Step 2: Get detailed profile of the first (best) match
                user = items[0]
                user_resp = await client.get(
                    self.USER_URL.format(username=user["login"]),
                    headers=headers,
                )

                if user_resp.status_code != 200:
                    duration = (time.monotonic() - start) * 1000
                    return self._make_result(
                        "unavailable",
                        error_message=f"GitHub user API returned {user_resp.status_code}",
                        duration_ms=duration,
                    )

                profile = user_resp.json()
                evidence = self._extract_evidence(profile)
                duration = (time.monotonic() - start) * 1000

                return self._make_result(
                    "success",
                    evidence=evidence,
                    duration_ms=duration,
                )

        except httpx.TimeoutException:
            duration = (time.monotonic() - start) * 1000
            logger.warning("GitHub API request timed out")
            return self._make_result(
                "unavailable",
                error_message="GitHub API request timed out",
                duration_ms=duration,
            )
        except Exception as e:
            duration = (time.monotonic() - start) * 1000
            logger.error(f"GitHub collector error: {e}")
            return self._make_result(
                "error",
                error_message=str(e),
                duration_ms=duration,
            )

    def _extract_evidence(self, profile: dict) -> list[CollectedEvidence]:
        """Extract structured evidence from a GitHub user profile."""
        evidence: list[CollectedEvidence] = []
        profile_url = profile.get("html_url", "")

        fields = {
            "name": profile.get("name"),
            "company": profile.get("company"),
            "location": profile.get("location"),
            "bio": profile.get("bio"),
            "username": profile.get("login"),
            "avatar_url": profile.get("avatar_url"),
            "blog": profile.get("blog"),
        }

        for field_name, value in fields.items():
            if value and str(value).strip():
                # Company field on GitHub often has "@" prefix
                clean_value = str(value).strip()
                if field_name == "company":
                    clean_value = clean_value.lstrip("@").strip()

                evidence.append(CollectedEvidence(
                    field=field_name,
                    value=clean_value,
                    type="profile_field",
                    source_platform="github",
                    source_url=profile_url,
                    confidence=0.75,  # GitHub email search is a strong match
                    raw_data={"github_id": profile.get("id")},
                ))

        # Add follower/repo stats as supplementary evidence
        if profile.get("public_repos"):
            evidence.append(CollectedEvidence(
                field="public_repos",
                value=str(profile["public_repos"]),
                type="activity_metric",
                source_platform="github",
                source_url=profile_url,
                confidence=0.90,
            ))

        if profile.get("followers"):
            evidence.append(CollectedEvidence(
                field="followers",
                value=str(profile["followers"]),
                type="activity_metric",
                source_platform="github",
                source_url=profile_url,
                confidence=0.90,
            ))

        return evidence
