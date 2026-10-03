"""OSINT collector using holehe.

Runs the holehe tool to check over 120 websites to see if the email is registered.
"""

from __future__ import annotations

import asyncio
import logging
import time

from app.collectors.base import BaseCollector, CollectedEvidence, CollectorResult

logger = logging.getLogger(__name__)


class OsintCollector(BaseCollector):
    name = "osint"
    platform = "holehe"

    async def collect(self, email: str) -> CollectorResult:
        start = time.monotonic()
        evidence: list[CollectedEvidence] = []
        errors: list[str] = []

        try:
            # Run holehe as a subprocess
            process = await asyncio.create_subprocess_exec(
                "holehe",
                email,
                "--only-used",
                "--no-color",
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
            )
            # Add a timeout so it doesn't hang forever
            try:
                stdout, stderr = await asyncio.wait_for(process.communicate(), timeout=45.0)
                output = stdout.decode("utf-8", errors="ignore")
                
                # holehe outputs [+] SiteName when an account is found
                for line in output.splitlines():
                    line = line.strip()
                    if line.startswith("[+]"):
                        # Extract the site name
                        site = line.replace("[+]", "").strip()
                        if site:
                            evidence.append(CollectedEvidence(
                                field="registered_site",
                                value=site,
                                type="cross_reference",
                                source_platform="osint",
                                source_url=None,
                                confidence=0.85, # holehe is usually quite accurate
                            ))
            except asyncio.TimeoutError:
                process.kill()
                errors.append("holehe execution timed out")

        except Exception as e:
            errors.append(f"holehe execution failed: {e}")

        duration = (time.monotonic() - start) * 1000

        if not evidence and errors:
            return self._make_result("unavailable", error_message="; ".join(errors), duration_ms=duration)
        elif not evidence:
            return self._make_result("no_results", duration_ms=duration)
        else:
            return self._make_result("success", evidence=evidence, duration_ms=duration)
