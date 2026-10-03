"""Email normalization, hashing, and validation utilities."""

from __future__ import annotations

import hashlib
import re

from email_validator import EmailNotValidError, validate_email


def normalize_email(email: str) -> str:
    """Normalize an email address to a canonical form.

    - Lowercases the entire address.
    - Strips leading/trailing whitespace.
    - For Gmail, removes dots and `+` suffixes from the local part.
    """
    email = email.strip().lower()

    try:
        result = validate_email(email, check_deliverability=False)
        email = result.normalized
    except EmailNotValidError:
        raise ValueError(f"Invalid email address: {email}")

    local, domain = email.split("@", 1)

    # Gmail-specific normalization
    if domain in ("gmail.com", "googlemail.com"):
        local = local.replace(".", "")
        if "+" in local:
            local = local[: local.index("+")]
        domain = "gmail.com"

    return f"{local}@{domain}"


def hash_email(email: str) -> str:
    """SHA-256 hash of a normalized email address."""
    normalized = normalize_email(email)
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def validate_email_format(email: str) -> bool:
    """Return True if the email has a valid format."""
    try:
        validate_email(email, check_deliverability=False)
        return True
    except EmailNotValidError:
        return False
