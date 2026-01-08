from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Float, ForeignKey, Index, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from aralects.models.base import DBModel, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from aralects.models.organization.model import Organization


class PhraseProject(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A project focused on phrases."""

    __tablename__ = "phrase_project"

    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    organization_id: Mapped[UUID] = mapped_column(
        ForeignKey("organization.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Relationships
    organization: Mapped["Organization"] = relationship(back_populates="phrase_projects")
    phrase_groups: Mapped[list[PhraseGroup]] = relationship(back_populates="project", cascade="all, delete-orphan")
    flags: Mapped[list[PhraseFlag]] = relationship(back_populates="project", cascade="all, delete-orphan")
    phrases: Mapped[list[LanguagePhrase]] = relationship(back_populates="project", cascade="all, delete-orphan")

    __table_args__ = (Index("ix_phrase_project_created_at", "created_at"),)


class PhraseGroup(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A group of related phrases within a project."""

    __tablename__ = "phrase_group"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("phrase_project.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    order_index: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    __table_args__ = (UniqueConstraint("project_id", "order_index", name="uq_phrase_group_order"),)

    # Relationships
    project: Mapped[PhraseProject] = relationship(back_populates="phrase_groups")
    phrases: Mapped[list[LanguagePhrase]] = relationship(back_populates="group")


class PhraseFlag(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A flag to categorize phrases within a project."""

    __tablename__ = "phrase_flag"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("phrase_project.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)

    # Relationships
    project: Mapped[PhraseProject] = relationship(back_populates="flags")
    phrases: Mapped[list[LanguagePhrase]] = relationship(back_populates="flag")


class LanguagePhrase(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """The core Phrase entity."""

    __tablename__ = "language_phrase"

    project_id: Mapped[UUID] = mapped_column(ForeignKey("phrase_project.id", ondelete="CASCADE"), nullable=False)
    group_id: Mapped[UUID | None] = mapped_column(ForeignKey("phrase_group.id", ondelete="SET NULL"))
    flag_id: Mapped[UUID | None] = mapped_column(ForeignKey("phrase_flag.id", ondelete="SET NULL"))

    order_index: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    gloss: Mapped[str] = mapped_column(String(512), nullable=False)
    linked_words: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default_factory=list, server_default="[]")

    __table_args__ = (
        # Unique order within a group
        UniqueConstraint("group_id", "order_index", name="uq_phrase_phrase_group_order"),
        # Unique order for ungrouped phrases within a project
        Index(
            "ix_phrase_project_ungrouped_order",
            "project_id",
            "order_index",
            unique=True,
            postgresql_where=text("group_id IS NULL"),
        ),
    )

    # Relationships
    project: Mapped[PhraseProject] = relationship(back_populates="phrases", lazy="joined")
    group: Mapped[PhraseGroup | None] = relationship(back_populates="phrases", lazy="joined")
    flag: Mapped[PhraseFlag | None] = relationship(back_populates="phrases", lazy="joined")
