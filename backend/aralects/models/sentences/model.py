from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ForeignKey, Index, Integer, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from aralects.models.base import DBModel, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from aralects.models.learning_concept.model import LearningConcept
    from aralects.models.organization.model import Organization


class SentenceConceptAssociation(DBModel, kw_only=True):
    """An association between a sentence and a concept."""

    __tablename__ = "sentence_concept_association"

    sentence_id: Mapped[UUID] = mapped_column(ForeignKey("sentence.id", ondelete="CASCADE"), primary_key=True)
    concept_id: Mapped[UUID] = mapped_column(ForeignKey("learning_concept.id", ondelete="CASCADE"), primary_key=True)

    frequency: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("1"))

    __table_args__ = (UniqueConstraint("sentence_id", "concept_id", name="uq_sentence_concept_association"),)

    # Relationships
    sentence: Mapped["Sentence"] = relationship(back_populates="concept_associations")
    concept: Mapped["LearningConcept"] = relationship(back_populates="sentence_associations")


class SentenceFlag(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A flag for a sentence."""

    __tablename__ = "sentence_flag"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("sentence_project.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)

    # Relationships
    project: Mapped[SentenceProject] = relationship(back_populates="flags")
    sentences: Mapped[list[Sentence]] = relationship(back_populates="flag")


class SentenceProject(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A project focused on sentence projects."""

    __tablename__ = "sentence_project"

    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    organization_id: Mapped[UUID] = mapped_column(
        ForeignKey("organization.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Relationships
    organization: Mapped["Organization"] = relationship(back_populates="sentence_projects")
    sentences: Mapped[list[Sentence]] = relationship(back_populates="project", cascade="all, delete-orphan")
    flags: Mapped[list[SentenceFlag]] = relationship(back_populates="project", cascade="all, delete-orphan")

    __table_args__ = (Index("ix_sentence_project_created_at", "created_at"),)


class Sentence(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A sentence in a sentence project."""

    __tablename__ = "sentence"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("sentence_project.id", ondelete="CASCADE"), nullable=False, index=True
    )
    flag_id: Mapped[UUID | None] = mapped_column(ForeignKey("sentence_flag.id", ondelete="SET NULL"))

    title: Mapped[str] = mapped_column(String(255), nullable=False)

    words: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default_factory=list, server_default="[]")
    english_variations: Mapped[list[str]] = mapped_column(
        JSONB, nullable=False, default_factory=list, server_default="[]"
    )
    arabic_variations: Mapped[list[list[dict]]] = mapped_column(
        JSONB, nullable=False, default_factory=list, server_default="[]"
    )

    dialogs: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default_factory=list, server_default="[]")

    linked_topics: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default_factory=list, server_default="[]")

    external_id: Mapped[str | None] = mapped_column(String(255), nullable=False)

    # Relationships
    project: Mapped[SentenceProject] = relationship(back_populates="sentences", lazy="joined")
    flag: Mapped[SentenceFlag | None] = relationship(back_populates="sentences", lazy="joined")
    concept_associations: Mapped[list[SentenceConceptAssociation]] = relationship(
        back_populates="sentence", cascade="all, delete-orphan"
    )
    learning_concepts: Mapped[list[LearningConcept]] = relationship(
        secondary=SentenceConceptAssociation.__table__,
        back_populates="sentences",
        overlaps="concept_associations,sentence,concept",
    )

    __table_args__ = (
        # Composite index to accelerate WHERE project_id AND ORDER BY id
        Index("ix_sentence_project_id_id", "project_id", "id"),
        # Index to speed joins via flag_id
        Index("ix_sentence_flag_id", "flag_id"),
    )
