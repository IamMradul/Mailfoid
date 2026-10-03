"""Tests for identity resolution and confidence scoring."""

import pytest

from app.services.identity_resolver import IdentityResolver, SIGNAL_WEIGHTS


class TestIdentityResolver:
    def setup_method(self):
        self.resolver = IdentityResolver()

    def test_empty_evidence(self):
        result = self.resolver.resolve([])
        assert result.confidence > 0  # always has email signal
        assert result.name is None
        assert result.company is None

    def test_single_source_basic(self):
        evidence = [
            {
                "field": "name",
                "value": "Alice Smith",
                "type": "profile_field",
                "source_platform": "github",
                "source_url": "https://github.com/alice",
                "confidence": 0.75,
            },
            {
                "field": "company",
                "value": "Acme Inc",
                "type": "profile_field",
                "source_platform": "github",
                "source_url": "https://github.com/alice",
                "confidence": 0.70,
            },
        ]
        result = self.resolver.resolve(evidence)
        assert result.name == "Alice Smith"
        assert result.company == "Acme Inc"
        assert 0 < result.confidence <= 1
        assert len(result.signals) >= 1  # at least the email signal

    def test_cross_source_corroboration(self):
        """Same name from two sources should produce a higher confidence."""
        evidence = [
            {
                "field": "name",
                "value": "Bob Jones",
                "type": "profile_field",
                "source_platform": "github",
                "source_url": "https://github.com/bob",
                "confidence": 0.75,
            },
            {
                "field": "name",
                "value": "Bob Jones",
                "type": "profile_field",
                "source_platform": "gravatar",
                "source_url": "https://gravatar.com/bob",
                "confidence": 0.70,
            },
        ]
        result = self.resolver.resolve(evidence)
        assert result.name == "Bob Jones"
        # Should have a cross-source signal
        cross_signals = [s for s in result.signals if s.source_b is not None]
        assert len(cross_signals) >= 1

    def test_picks_highest_confidence_value(self):
        """When two sources disagree, pick the one with higher confidence."""
        evidence = [
            {
                "field": "location",
                "value": "New York",
                "type": "profile_field",
                "source_platform": "github",
                "source_url": "https://github.com/alice",
                "confidence": 0.80,
            },
            {
                "field": "location",
                "value": "San Francisco",
                "type": "profile_field",
                "source_platform": "gravatar",
                "source_url": "https://gravatar.com/alice",
                "confidence": 0.60,
            },
        ]
        result = self.resolver.resolve(evidence)
        assert result.location == "New York"  # higher confidence

    def test_confidence_never_exceeds_099(self):
        """Even with many signals, confidence should not exceed 0.99."""
        evidence = [
            {"field": f, "value": "test", "type": "profile_field",
             "source_platform": "github", "confidence": 0.90}
            for f in ["name", "company", "username", "location", "email"]
        ] + [
            {"field": f, "value": "test", "type": "profile_field",
             "source_platform": "gravatar", "confidence": 0.85}
            for f in ["name", "company", "username", "location", "email"]
        ]
        result = self.resolver.resolve(evidence)
        assert result.confidence <= 0.99

    def test_signals_are_serializable(self):
        evidence = [
            {
                "field": "name",
                "value": "Test User",
                "type": "profile_field",
                "source_platform": "github",
                "confidence": 0.75,
            },
        ]
        result = self.resolver.resolve(evidence)
        signals_dict = result.to_signals_dict()
        assert isinstance(signals_dict, list)
        for signal in signals_dict:
            assert "type" in signal
            assert "strength" in signal
            assert "weight" in signal
            assert "description" in signal

    def test_signal_weight_table_completeness(self):
        """All expected signals should be in the weight table."""
        expected = [
            "same_email", "same_verified_domain", "cross_linked_profiles",
            "same_username", "same_company", "same_name", "same_location",
        ]
        for signal_type in expected:
            assert signal_type in SIGNAL_WEIGHTS
            strength, weight = SIGNAL_WEIGHTS[signal_type]
            assert strength in ("strong", "medium", "weak")
            assert 0 < weight <= 1
