from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Index, ForeignKey, String, Text, Integer, and_, func, select, desc, UniqueConstraint, Float, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from aralects.models.base import DBModel, UUIDMixin, TimestampMixin
from aralects.models.language_function.model import ConceptFunctionAssociation, FunctionLevelProject, LanguageFunction
from aralects.models.sentences.model import SentenceConceptAssociation

if TYPE_CHECKING:
    from aralects.models.organization.model import Organization
    from aralects.models.sentences.model import Sentence


class ConceptProject(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A project focused on learning concepts."""

    __tablename__ = "concept_project"

    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)

    system_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)
    organization_id: Mapped[UUID] = mapped_column(
        ForeignKey("organization.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Relationships
    organization: Mapped["Organization"] = relationship(back_populates="concept_projects")
    concept_groups: Mapped[list[ConceptGroup]] = relationship(back_populates="project", cascade="all, delete-orphan")
    flags: Mapped[list[ConceptFlag]] = relationship(back_populates="project", cascade="all, delete-orphan")
    learning_concepts: Mapped[list[LearningConcept]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    function_level_projects: Mapped[list[FunctionLevelProject]] = relationship(  # noqa: F821
        back_populates="concept_project"
    )

    __table_args__ = (Index("ix_concept_project_created_at", "created_at"),)


class ConceptGroup(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A group of related learning concepts within a project."""

    __tablename__ = "concept_group"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("concept_project.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    order_index: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    __table_args__ = (UniqueConstraint("project_id", "order_index", name="uq_concept_group_order"),)

    # Relationships
    project: Mapped[ConceptProject] = relationship(back_populates="concept_groups")
    learning_concepts: Mapped[list[LearningConcept]] = relationship(back_populates="group")


class ConceptFlag(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A flag for a learning concept."""

    __tablename__ = "concept_flag"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("concept_project.id", ondelete="CASCADE"), nullable=False, index=True
    )

    name: Mapped[str] = mapped_column(String(255), nullable=False)

    # Relationships
    project: Mapped[ConceptProject] = relationship(back_populates="flags")
    learning_concepts: Mapped[list[LearningConcept]] = relationship(back_populates="flag")


class LearningConcept(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A specific learning concept, which can be versioned."""

    __tablename__ = "learning_concept"

    project_id: Mapped[UUID] = mapped_column(ForeignKey("concept_project.id", ondelete="CASCADE"), nullable=False)
    group_id: Mapped[UUID | None] = mapped_column(ForeignKey("concept_group.id", ondelete="SET NULL"))
    flag_id: Mapped[UUID | None] = mapped_column(ForeignKey("concept_flag.id", ondelete="SET NULL"))
    order_index: Mapped[float] = mapped_column(Float, nullable=False, index=True)
    linked_words: Mapped[list[dict]] = mapped_column(JSONB, nullable=False, default_factory=list, server_default="[]")

    __table_args__ = (
        UniqueConstraint("group_id", "order_index", name="uq_learning_concept_group_order"),
        Index(
            "ix_learning_concept_project_ungrouped_order",
            "project_id",
            "order_index",
            unique=True,
            postgresql_where=text("group_id IS NULL"),
        ),
    )

    # Relationships
    project: Mapped[ConceptProject] = relationship(back_populates="learning_concepts", lazy="joined")
    group: Mapped[ConceptGroup | None] = relationship(back_populates="learning_concepts", lazy="joined")
    flag: Mapped[ConceptFlag | None] = relationship(back_populates="learning_concepts", lazy="joined")
    versions: Mapped[list[ConceptVersion]] = relationship(
        back_populates="learning_concept",
        cascade="all, delete-orphan",
        order_by=lambda: desc(ConceptVersion.version_id),
    )
    functions: Mapped[list[LanguageFunction]] = relationship(
        secondary=ConceptFunctionAssociation.__table__, back_populates="learning_concepts"
    )
    sentences: Mapped[list[Sentence]] = relationship(
        secondary=SentenceConceptAssociation.__table__,
        back_populates="learning_concepts",
        overlaps="concept_associations,sentence,concept",
    )
    sentence_associations: Mapped[list[SentenceConceptAssociation]] = relationship(
        back_populates="concept", cascade="all, delete-orphan", overlaps="learning_concepts,sentences"
    )

    latest_version: Mapped["ConceptVersion"] = relationship(
        primaryjoin=lambda: and_(
            LearningConcept.id == ConceptVersion.learning_concept_id,
            ConceptVersion.version_id
            == select(func.max(ConceptVersion.version_id))
            .where(ConceptVersion.learning_concept_id == LearningConcept.id)
            .correlate_except(ConceptVersion)
            .scalar_subquery(),
        ),
        viewonly=True,
        uselist=False,
        lazy="joined",
    )


class ConceptVersion(DBModel, TimestampMixin, kw_only=True):
    """A specific version of a learning concept's content."""

    __tablename__ = "concept_version"

    learning_concept_id: Mapped[UUID] = mapped_column(
        ForeignKey("learning_concept.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    version_id: Mapped[int] = mapped_column(Integer, primary_key=True, default=0)

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    subtitle: Mapped[str | None] = mapped_column(String(255), nullable=True)
    short_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    prompt_context: Mapped[str] = mapped_column(Text, nullable=False)
    lesson: Mapped[str] = mapped_column(Text, nullable=False)

    # Relationships
    learning_concept: Mapped[LearningConcept] = relationship(back_populates="versions")
