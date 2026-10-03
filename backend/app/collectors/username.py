"""Username guesser collector.

Guesses the username from the email handle (part before @) and checks
various public APIs (like Chess.com, Lichess) to see if that username exists.
"""

from __future__ import annotations

import logging
import time

import httpx

from app.collectors.base import BaseCollector, CollectedEvidence, CollectorResult

logger = logging.getLogger(__name__)


class UsernameCollector(BaseCollector):
    name = "username_guesser"
    platform = "multiple"

    async def collect(self, email: str) -> CollectorResult:
        start = time.monotonic()
        evidence: list[CollectedEvidence] = []
        errors: list[str] = []

        username = email.split("@")[0]
        
        async with httpx.AsyncClient(timeout=10.0, follow_redirects=True, headers={"User-Agent": "EmailIntelligence/1.0"}) as client:
            # Check Chess.com
            try:
                chess_resp = await client.get(f"https://api.chess.com/pub/player/{username}")
                if chess_resp.status_code == 200:
                    data = chess_resp.json()
                    profile_url = data.get("url", f"https://www.chess.com/member/{username}")
                    evidence.append(CollectedEvidence(
                        field="linked_account",
                        value=profile_url,
                        type="cross_reference",
                        source_platform="chess.com",
                        source_url=profile_url,
                        confidence=0.40, # Lower confidence since it's just a username match
                    ))
                    if "name" in data:
                        evidence.append(CollectedEvidence(
                            field="name",
                            value=data["name"],
                            type="profile_field",
                            source_platform="chess.com",
                            source_url=profile_url,
                            confidence=0.40,
                        ))
                    if "avatar" in data:
                        evidence.append(CollectedEvidence(
                            field="avatar_url",
                            value=data["avatar"],
                            type="profile_field",
                            source_platform="chess.com",
                            source_url=profile_url,
                            confidence=0.40,
                        ))
            except Exception as e:
                errors.append(f"chess.com: {e}")

            # Check Lichess
            try:
                lichess_resp = await client.get(f"https://lichess.org/api/user/{username}")
                if lichess_resp.status_code == 200:
                    data = lichess_resp.json()
                    profile_url = data.get("url", f"https://lichess.org/@/{username}")
                    evidence.append(CollectedEvidence(
                        field="linked_account",
                        value=profile_url,
                        type="cross_reference",
                        source_platform="lichess",
                        source_url=profile_url,
                        confidence=0.40,
                    ))
                    profile_data = data.get("profile", {})
                    if "firstName" in profile_data:
                        name = profile_data.get("firstName", "") + " " + profile_data.get("lastName", "")
                        evidence.append(CollectedEvidence(
                            field="name",
                            value=name.strip(),
                            type="profile_field",
                            source_platform="lichess",
                            source_url=profile_url,
                            confidence=0.40,
                        ))
                    if "bio" in profile_data:
                        evidence.append(CollectedEvidence(
                            field="bio",
                            value=profile_data["bio"],
                            type="profile_field",
                            source_platform="lichess",
                            source_url=profile_url,
                            confidence=0.40,
                        ))
            except Exception as e:
                errors.append(f"lichess: {e}")

        duration = (time.monotonic() - start) * 1000

        if not evidence and errors:
            return self._make_result("unavailable", error_message="; ".join(errors), duration_ms=duration)
        elif not evidence:
            return self._make_result("no_results", duration_ms=duration)
        else:
            return self._make_result("success", evidence=evidence, duration_ms=duration)
