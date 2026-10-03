"""Search model."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from enum import Enum as PyEnum

from sqlalchemy import DateTime, Enum, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class SearchStatus(str, PyEnum):
    QUEUED = "queued"
    VALIDATING = "validating"
    CHECKING_CACHE = "checking_cache"
    COLLECTING = "collecting"
    RESOLVING = "resolving"
    SCORING = "scoring"
    COMPLETED = "completed"
    FAILED = "failed"
    PARTIAL = "partial"
    SUPPRESSED = "suppressed"


class Search(Base):
    __tablename__ = "searches"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )
    email_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    normalized_email: Mapped[str] = mapped_column(String(320), nullable=False)
    status: Mapped[SearchStatus] = mapped_column(
        Enum(SearchStatus, name="search_status", values_callable=lambda obj: [e.value for e in obj]),
        default=SearchStatus.QUEUED,
        nullable=False,
    )
    error_message: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    user = relationship("User", back_populates="searches", lazy="selectin")
    search_profiles = relationship("SearchProfile", back_populates="search", lazy="selectin")
