"""Tests for email utilities — validation, normalization, hashing."""

import pytest

from app.services.email_utils import hash_email, normalize_email, validate_email_format


class TestValidateEmailFormat:
    def test_valid_email(self):
        assert validate_email_format("user@example.com") is True

    def test_valid_email_with_plus(self):
        assert validate_email_format("user+tag@example.com") is True

    def test_invalid_missing_at(self):
        assert validate_email_format("userexample.com") is False

    def test_invalid_missing_domain(self):
        assert validate_email_format("user@") is False

    def test_invalid_empty(self):
        assert validate_email_format("") is False

    def test_invalid_spaces(self):
        assert validate_email_format("user @example.com") is False


class TestNormalizeEmail:
    def test_lowercase(self):
        assert normalize_email("User@Example.COM") == "user@example.com"

    def test_strip_whitespace(self):
        assert normalize_email("  user@example.com  ") == "user@example.com"

    def test_gmail_dots_removed(self):
        result = normalize_email("u.s.e.r@gmail.com")
        assert result == "user@gmail.com"

    def test_gmail_plus_removed(self):
        result = normalize_email("user+tag@gmail.com")
        assert result == "user@gmail.com"

    def test_googlemail_normalized_to_gmail(self):
        result = normalize_email("user@googlemail.com")
        assert result == "user@gmail.com"

    def test_non_gmail_preserves_dots(self):
        result = normalize_email("first.last@company.com")
        assert result == "first.last@company.com"

    def test_non_gmail_preserves_plus(self):
        result = normalize_email("user+tag@company.com")
        assert result == "user+tag@company.com"

    def test_invalid_raises_value_error(self):
        with pytest.raises(ValueError):
            normalize_email("not-an-email")


class TestHashEmail:
    def test_deterministic(self):
        h1 = hash_email("user@example.com")
        h2 = hash_email("user@example.com")
        assert h1 == h2

    def test_different_emails_different_hashes(self):
        h1 = hash_email("alice@example.com")
        h2 = hash_email("bob@example.com")
        assert h1 != h2

    def test_case_insensitive(self):
        h1 = hash_email("User@Example.com")
        h2 = hash_email("user@example.com")
        assert h1 == h2

    def test_hash_is_sha256_length(self):
        h = hash_email("test@test.com")
        assert len(h) == 64

    def test_gmail_normalization_affects_hash(self):
        h1 = hash_email("u.s.e.r@gmail.com")
        h2 = hash_email("user@gmail.com")
        assert h1 == h2
