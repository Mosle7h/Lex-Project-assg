from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Float, ForeignKey, Index, Integer, String, Text, UniqueConstraint, and_, func, select, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from aralects.models.base import DBModel, UUIDMixin, TimestampMixin

if TYPE_CHECKING:
    from aralects.models.learning_concept.model import ConceptProject, LearningConcept
    from aralects.models.organization.model import Organization


class ConceptFunctionAssociation(DBModel, kw_only=True):
    __tablename__ = "learning_concept_function_association"
    learning_concept_id: Mapped[UUID] = mapped_column(
        ForeignKey("learning_concept.id", ondelete="CASCADE"), primary_key=True
    )
    language_function_id: Mapped[UUID] = mapped_column(
        ForeignKey("language_function.id", ondelete="CASCADE"), primary_key=True
    )

    repetitions: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("4"))
    order_index: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    __table_args__ = (
        UniqueConstraint("language_function_id", "order_index", name="uq_concept_function_association_order"),
    )


class FunctionLevelProject(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A project focused on language functions and proficiency levels."""

    __tablename__ = "function_level_project"

    name: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    concept_project_id: Mapped[UUID | None] = mapped_column(ForeignKey("concept_project.id", ondelete="SET NULL"))
    organization_id: Mapped[UUID] = mapped_column(
        ForeignKey("organization.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Relationships
    organization: Mapped["Organization"] = relationship(back_populates="function_projects")
    concept_project: Mapped[ConceptProject | None] = relationship(back_populates="function_level_projects")
    levels: Mapped[list[Level]] = relationship(back_populates="project", cascade="all, delete-orphan")

    __table_args__ = (Index("ix_function_level_project_created_at", "created_at"),)


class Level(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A proficiency level within a function-level project."""

    __tablename__ = "level"

    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("function_level_project.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    order_index: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    __table_args__ = (UniqueConstraint("project_id", "order_index", name="uq_level_project_order"),)

    # Relationships
    project: Mapped[FunctionLevelProject] = relationship(back_populates="levels")
    language_functions: Mapped[list[LanguageFunction]] = relationship(
        back_populates="level", cascade="all, delete-orphan"
    )


class LanguageFunction(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """A specific language function, which can be versioned."""

    __tablename__ = "language_function"

    level_id: Mapped[UUID] = mapped_column(ForeignKey("level.id", ondelete="CASCADE"), nullable=False, index=True)
    order_index: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    __table_args__ = (UniqueConstraint("level_id", "order_index", name="uq_level_function_order"),)

    # Relationships
    level: Mapped[Level] = relationship(back_populates="language_functions", lazy="joined")
    versions: Mapped[list[FunctionVersion]] = relationship(
        back_populates="language_function", cascade="all, delete-orphan"
    )
    learning_concepts: Mapped[list[LearningConcept]] = relationship(
        secondary=ConceptFunctionAssociation.__table__, back_populates="functions"
    )

    latest_version: Mapped["FunctionVersion"] = relationship(
        primaryjoin=lambda: and_(
            LanguageFunction.id == FunctionVersion.language_function_id,
            FunctionVersion.version_id
            == select(func.max(FunctionVersion.version_id))
            .where(FunctionVersion.language_function_id == LanguageFunction.id)
            .correlate_except(FunctionVersion)
            .scalar_subquery(),
        ),
        viewonly=True,
        uselist=False,
        lazy="joined",
    )


class FunctionVersion(DBModel, TimestampMixin, kw_only=True):
    """A specific version of a language function's content."""

    __tablename__ = "function_version"

    language_function_id: Mapped[UUID] = mapped_column(
        ForeignKey("language_function.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    version_id: Mapped[int] = mapped_column(Integer, primary_key=True, default=0)

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    # Relationships
    language_function: Mapped[LanguageFunction] = relationship(back_populates="versions")
