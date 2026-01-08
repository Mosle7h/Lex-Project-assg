from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from aralects.models.base import DBModel, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from aralects.models.organization.model import Organization, UserOrganization


class User(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """Basic user model – supports future collaboration features."""

    __tablename__ = "user_account"

    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(255), nullable=False, default="user")
    active_organization_id: Mapped[UUID] = mapped_column(
        ForeignKey("organization.id", ondelete="SET NULL"), nullable=True, index=True
    )

    # Relationships
    organizations: Mapped[list[UserOrganization]] = relationship(back_populates="user", cascade="all, delete-orphan")
    active_organization: Mapped[Organization | None] = relationship(
        foreign_keys=[active_organization_id], post_update=True
    )

    __table_args__ = (Index("ix_user_email", "email", unique=True), Index("ix_user_created_at", "created_at"))
