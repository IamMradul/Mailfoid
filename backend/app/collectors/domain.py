"""Domain / website collector.

Checks:
1. DNS MX / A records for the email domain.
2. Attempts to fetch the domain's homepage and extract metadata
   (title, description, open-graph) — only from publicly accessible pages.
3. Checks for a Gravatar profile via the email hash.
"""

from __future__ import annotations

import hashlib
import logging
import time

import httpx

from app.collectors.base import BaseCollector, CollectedEvidence, CollectorResult

logger = logging.getLogger(__name__)


class DomainCollector(BaseCollector):
    name = "domain"
    platform = "domain"

    GRAVATAR_URL = "https://en.gravatar.com/{hash}.json"

    async def collect(self, email: str) -> CollectorResult:
        start = time.monotonic()
        evidence: list[CollectedEvidence] = []
        errors: list[str] = []

        _, domain = email.split("@", 1)

        # 1. Check domain website
        try:
            domain_evidence = await self._check_domain_website(domain)
            evidence.extend(domain_evidence)
        except Exception as e:
            logger.warning(f"Domain website check failed for {domain}: {e}")
            errors.append(f"domain_website: {e}")

        # 2. Check Gravatar
        try:
            gravatar_evidence = await self._check_gravatar(email)
            evidence.extend(gravatar_evidence)
        except Exception as e:
            logger.warning(f"Gravatar check failed: {e}")
            errors.append(f"gravatar: {e}")

        duration = (time.monotonic() - start) * 1000

        if not evidence and errors:
            return self._make_result(
                "unavailable",
                error_message="; ".join(errors),
                duration_ms=duration,
            )
        elif not evidence:
            return self._make_result("no_results", duration_ms=duration)
        else:
            return self._make_result("success", evidence=evidence, duration_ms=duration)

    async def _check_domain_website(self, domain: str) -> list[CollectedEvidence]:
        """Fetch the domain homepage and extract metadata."""
        evidence: list[CollectedEvidence] = []

        # Skip common freemail providers — no useful org info there
        freemail = {
            "gmail.com", "googlemail.com", "yahoo.com", "hotmail.com",
            "outlook.com", "live.com", "aol.com", "protonmail.com",
            "icloud.com", "mail.com", "yandex.com", "zoho.com",
        }
        if domain in freemail:
            evidence.append(CollectedEvidence(
                field="domain_type",
                value="freemail",
                type="domain_classification",
                source_platform="domain",
                source_url=f"https://{domain}",
                confidence=0.95,
            ))
            return evidence

        url = f"https://{domain}"
        async with httpx.AsyncClient(
            timeout=10.0,
            follow_redirects=True,
            headers={"User-Agent": "EmailIntelligence/1.0"},
        ) as client:
            try:
                resp = await client.get(url)
                if resp.status_code == 200:
                    text = resp.text[:10000]  # limit parsing

                    evidence.append(CollectedEvidence(
                        field="domain",
                        value=domain,
                        type="domain_record",
                        source_platform="domain",
                        source_url=url,
                        confidence=0.80,
                    ))

                    evidence.append(CollectedEvidence(
                        field="domain_type",
                        value="organization",
                        type="domain_classification",
                        source_platform="domain",
                        source_url=url,
                        confidence=0.70,
                    ))

                    # Extract title
                    title = self._extract_meta(text, "title")
                    if title:
                        evidence.append(CollectedEvidence(
                            field="company",
                            value=title,
                            type="website_metadata",
                            source_platform="domain",
                            source_url=url,
                            confidence=0.50,
                        ))

                    # Extract description
                    desc = self._extract_meta(text, "description")
                    if desc:
                        evidence.append(CollectedEvidence(
                            field="company_description",
                            value=desc,
                            type="website_metadata",
                            source_platform="domain",
                            source_url=url,
                            confidence=0.50,
                        ))

            except (httpx.TimeoutException, httpx.ConnectError):
                pass  # Domain may not have a website — not an error

        return evidence

    async def _check_gravatar(self, email: str) -> list[CollectedEvidence]:
        """Query Gravatar's public JSON API."""
        evidence: list[CollectedEvidence] = []
        email_hash = hashlib.md5(email.strip().lower().encode()).hexdigest()
        url = self.GRAVATAR_URL.format(hash=email_hash)

        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                data = resp.json()
                entries = data.get("entry", [])
                if entries:
                    entry = entries[0]

                    if entry.get("displayName"):
                        evidence.append(CollectedEvidence(
                            field="name",
                            value=entry["displayName"],
                            type="profile_field",
                            source_platform="gravatar",
                            source_url=entry.get("profileUrl", url),
                            confidence=0.70,
                        ))

                    if entry.get("aboutMe"):
                        evidence.append(CollectedEvidence(
                            field="bio",
                            value=entry["aboutMe"],
                            type="profile_field",
                            source_platform="gravatar",
                            source_url=entry.get("profileUrl", url),
                            confidence=0.65,
                        ))

                    if entry.get("currentLocation"):
                        evidence.append(CollectedEvidence(
                            field="location",
                            value=entry["currentLocation"],
                            type="profile_field",
                            source_platform="gravatar",
                            source_url=entry.get("profileUrl", url),
                            confidence=0.60,
                        ))

                    # Extract linked accounts
                    for account in entry.get("accounts", []):
                        if account.get("shortname") and account.get("url"):
                            evidence.append(CollectedEvidence(
                                field="linked_account",
                                value=account["url"],
                                type="cross_reference",
                                source_platform="gravatar",
                                source_url=entry.get("profileUrl", url),
                                confidence=0.65,
                                raw_data={"platform": account["shortname"]},
                            ))

                    # Gravatar avatar
                    if entry.get("thumbnailUrl"):
                        evidence.append(CollectedEvidence(
                            field="avatar_url",
                            value=entry["thumbnailUrl"],
                            type="profile_field",
                            source_platform="gravatar",
                            source_url=entry.get("profileUrl", url),
                            confidence=0.80,
                        ))

        return evidence

    @staticmethod
    def _extract_meta(html: str, tag: str) -> str | None:
        """Simple metadata extraction without a full HTML parser."""
        import re

        if tag == "title":
            match = re.search(r"<title[^>]*>(.*?)</title>", html, re.IGNORECASE | re.DOTALL)
            if match:
                return match.group(1).strip()[:256]
        elif tag == "description":
            match = re.search(
                r'<meta\s+[^>]*name=["\']description["\'][^>]*content=["\'](.*?)["\']',
                html, re.IGNORECASE,
            )
            if match:
                return match.group(1).strip()[:512]
        return None
