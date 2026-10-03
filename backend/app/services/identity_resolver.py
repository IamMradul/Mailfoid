"""Identity resolution — signal-based, transparent, deterministic."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class Signal:
    """A single piece of evidence contributing to identity confidence."""
    type: str  # e.g., "same_email", "same_username", "same_name"
    strength: str  # "strong", "medium", "weak"
    weight: float  # numeric weight for score calculation
    description: str  # human-readable explanation
    source_a: str  # first source
    source_b: str | None = None  # second source (for cross-references)


# ── Signal weight table (§9) ─────────────────────
SIGNAL_WEIGHTS: dict[str, tuple[str, float]] = {
    "same_email": ("strong", 0.95),
    "same_verified_domain": ("strong", 0.85),
    "cross_linked_profiles": ("strong", 0.80),
    "same_username": ("medium", 0.55),
    "same_company": ("medium", 0.50),
    "same_name": ("weak", 0.30),
    "same_location": ("weak", 0.20),
}


@dataclass
class ResolvedIdentity:
    """A candidate identity with transparent confidence."""
    name: str | None = None
    company: str | None = None
    job_title: str | None = None
    location: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    confidence: float = 0.0
    signals: list[Signal] = field(default_factory=list)
    evidence_ids: list[str] = field(default_factory=list)

    def to_signals_dict(self) -> list[dict[str, Any]]:
        """Serialize signals for JSON storage in profiles.confidence_signals."""
        return [
            {
                "type": s.type,
                "strength": s.strength,
                "weight": s.weight,
                "description": s.description,
                "source_a": s.source_a,
                "source_b": s.source_b,
            }
            for s in self.signals
        ]


class IdentityResolver:
    """Takes evidence from multiple collectors and produces candidate identities
    with transparent, deterministic confidence scores.

    The confidence score is NOT opaque — it's always returned alongside the
    contributing signals, so the UI can explain *why* a score is what it is.
    """

    def resolve(self, evidence_list: list[dict[str, Any]]) -> ResolvedIdentity:
        """Given a flat list of evidence dicts from collectors, produce a resolved identity.

        Each evidence dict has keys: field, value, source_platform, source_url, confidence, type.
        """
        signals: list[Signal] = []
        # Group evidence by field
        by_field: dict[str, list[dict[str, Any]]] = {}
        for ev in evidence_list:
            by_field.setdefault(ev["field"], []).append(ev)

        # Attribute extraction with best-source selection
        best: dict[str, tuple[str, str, float]] = {}  # field -> (value, source, confidence)
        for f, items in by_field.items():
            # Pick the item with highest confidence
            top = max(items, key=lambda x: x.get("confidence", 0))
            best[f] = (top["value"], top["source_platform"], top.get("confidence", 0))

        # Cross-source signal detection
        for f, items in by_field.items():
            if len(items) >= 2:
                # Same field from multiple sources → corroboration
                sources = list({it["source_platform"] for it in items})
                values = list({it["value"] for it in items})

                if len(values) == 1 and len(sources) >= 2:
                    # Same value from different sources
                    sig_type = self._field_to_signal_type(f)
                    strength, weight = SIGNAL_WEIGHTS.get(sig_type, ("weak", 0.20))
                    signals.append(Signal(
                        type=sig_type,
                        strength=strength,
                        weight=weight,
                        description=f"'{f}' matches across {', '.join(sources)}",
                        source_a=sources[0],
                        source_b=sources[1] if len(sources) > 1 else None,
                    ))

        # Email-match signal (always present since we searched by email)
        email_strength, email_weight = SIGNAL_WEIGHTS["same_email"]
        signals.append(Signal(
            type="same_email",
            strength=email_strength,
            weight=email_weight,
            description="Profile is directly associated with the searched email address",
            source_a="email_search",
        ))

        # Calculate composite confidence
        if signals:
            # Use the maximum signal weight, boosted slightly by corroboration count
            max_weight = max(s.weight for s in signals)
            corroboration_bonus = min(0.05 * (len(signals) - 1), 0.10)
            confidence = min(max_weight + corroboration_bonus, 0.99)
        else:
            confidence = 0.0

        # Build the resolved identity
        identity = ResolvedIdentity(
            name=best.get("name", (None, None, 0))[0],
            company=best.get("company", (None, None, 0))[0],
            job_title=best.get("job_title", (None, None, 0))[0],
            location=best.get("location", (None, None, 0))[0],
            bio=best.get("bio", (None, None, 0))[0],
            avatar_url=best.get("avatar_url", (None, None, 0))[0],
            confidence=round(confidence, 4),
            signals=signals,
            evidence_ids=[ev.get("id", "") for ev in evidence_list if ev.get("id")],
        )

        return identity

    @staticmethod
    def _field_to_signal_type(field: str) -> str:
        """Map an evidence field name to the signal table key."""
        mapping = {
            "email": "same_email",
            "domain": "same_verified_domain",
            "username": "same_username",
            "company": "same_company",
            "name": "same_name",
            "location": "same_location",
        }
        return mapping.get(field, "same_name")
