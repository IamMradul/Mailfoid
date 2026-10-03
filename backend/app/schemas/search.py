"""Search & profile response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


# ── Search ────────────────────────────────────────
class SearchRequest(BaseModel):
    email: EmailStr


class SearchResponse(BaseModel):
    search_id: str
    status: str
    message: str | None = None

    class Config:
        from_attributes = True


class SearchStatusResponse(BaseModel):
    search_id: str
    status: str
    error_message: str | None = None
    created_at: datetime
    completed_at: datetime | None = None
    profiles: list[ProfileSummary] = []

    class Config:
        from_attributes = True


class SearchHistoryItem(BaseModel):
    search_id: str
    email_hash: str
    status: str
    created_at: datetime
    completed_at: datetime | None = None
    profile_count: int = 0

    class Config:
        from_attributes = True


class SearchHistoryResponse(BaseModel):
    searches: list[SearchHistoryItem]
    total: int
    page: int
    page_size: int


# ── Evidence ──────────────────────────────────────
class EvidenceResponse(BaseModel):
    id: str
    type: str
    field: str
    value: str
    source_platform: str
    source_url: str | None = None
    confidence: float
    collected_at: datetime
    is_latest: bool

    class Config:
        from_attributes = True


# ── Identity ─────────────────────────────────────
class IdentityResponse(BaseModel):
    id: str
    platform: str
    username: str | None = None
    profile_url: str | None = None
    display_name: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    confidence: float
    raw_data: dict[str, Any] | None = None

    class Config:
        from_attributes = True


# ── Profile ───────────────────────────────────────
class ProfileSummary(BaseModel):
    id: str
    name: str | None = None
    company: str | None = None
    job_title: str | None = None
    location: str | None = None
    confidence: float
    identity_count: int = 0
    evidence_count: int = 0

    class Config:
        from_attributes = True


class ProfileDetailResponse(BaseModel):
    id: str
    name: str | None = None
    company: str | None = None
    job_title: str | None = None
    location: str | None = None
    bio: str | None = None
    avatar_url: str | None = None
    confidence: float
    confidence_signals: dict[str, Any] | None = None
    created_at: datetime
    updated_at: datetime
    identities: list[IdentityResponse] = []
    evidence: list[EvidenceResponse] = []

    class Config:
        from_attributes = True


# ── Reports ───────────────────────────────────────
class ReportCreate(BaseModel):
    profile_id: str
    reason: str = Field(min_length=10, max_length=2000)


class ReportResponse(BaseModel):
    id: str
    profile_id: str
    reason: str
    status: str
    created_at: datetime
    resolved_at: datetime | None = None

    class Config:
        from_attributes = True


# ── Suppression ──────────────────────────────────
class SuppressionRequestCreate(BaseModel):
    email: EmailStr
    reason: str = Field(min_length=10, max_length=2000)


class SuppressionRequestResponse(BaseModel):
    message: str


# Forward-ref update
SearchStatusResponse.model_rebuild()
