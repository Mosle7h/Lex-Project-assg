from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from aralects.models.base import DBModel, UUIDMixin, TimestampMixin

if TYPE_CHECKING:
    from aralects.models.organization.model import Organization


class LexiconProject(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    __tablename__ = "lexicon_project"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    organization_id: Mapped[UUID] = mapped_column(
        ForeignKey("organization.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    organization: Mapped["Organization"] = relationship(back_populates="lexicon_projects")
    roots: Mapped[list["Root"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
    )


class Root(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    __tablename__ = "lexicon_root"

    root: Mapped[str] = mapped_column(String(255), nullable=False)
    project_id: Mapped[UUID] = mapped_column(
        ForeignKey("lexicon_project.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    project: Mapped["LexiconProject"] = relationship(back_populates="roots")
    lexemes: Mapped[list["Lexeme"]] = relationship(
        back_populates="root",
        cascade="all, delete-orphan",
    )


class Lexeme(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    __tablename__ = "lexicon_lexeme"

    lemma: Mapped[str] = mapped_column(String(255), nullable=False)
    pos: Mapped[str] = mapped_column(String(100), nullable=False)
    gloss: Mapped[str] = mapped_column(String(512), nullable=False)
    gloss_msa: Mapped[str | None] = mapped_column(String(512))

    root_id: Mapped[UUID] = mapped_column(
        ForeignKey("lexicon_root.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    root: Mapped["Root"] = relationship(back_populates="lexemes")
    inflections: Mapped[list["Inflection"]] = relationship(
        back_populates="lexeme",
        cascade="all, delete-orphan",
    )


class Inflection(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    __tablename__ = "lexicon_inflection"

    form: Mapped[str] = mapped_column(String(255), nullable=False)
    analysis: Mapped[str | None] = mapped_column(String(255))
    features: Mapped[str | None] = mapped_column(String(255))
    pronunciation: Mapped[str | None] = mapped_column(String(255))

    lexeme_id: Mapped[UUID] = mapped_column(
        ForeignKey("lexicon_lexeme.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    lexeme: Mapped["Lexeme"] = relationship(back_populates="inflections")
