from __future__ import annotations

from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from aralects.models.base import DBModel, UUIDMixin, TimestampMixin

if TYPE_CHECKING:
    from aralects.models.language_function.model import FunctionLevelProject
    from aralects.models.language_phrase.model import PhraseProject
    from aralects.models.learning_concept.model import ConceptProject
    from aralects.models.sentences.model import SentenceProject
    from aralects.models.user.model import User
    from aralects.models.lexicon.model import LexiconProject



class Organization(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """An organization that owns projects and has members."""

    __tablename__ = "organization"

    name: Mapped[str] = mapped_column(String(255), nullable=False)

    # Relationships
    members: Mapped[list[UserOrganization]] = relationship(
        back_populates="organization",
        cascade="all, delete-orphan",
    )
    concept_projects: Mapped[list["ConceptProject"]] = relationship(back_populates="organization")
    function_projects: Mapped[list["FunctionLevelProject"]] = relationship(back_populates="organization")
    phrase_projects: Mapped[list["PhraseProject"]] = relationship(back_populates="organization")
    sentence_projects: Mapped[list["SentenceProject"]] = relationship(back_populates="organization")

    # Lexicon Projects
    lexicon_projects: Mapped[list["LexiconProject"]] = relationship(back_populates="organization")

    __table_args__ = (Index("ix_organization_created_at", "created_at"),)


class UserOrganization(DBModel, UUIDMixin, TimestampMixin, kw_only=True):
    """Association table for users and organizations with roles."""

    __tablename__ = "user_organization"

    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("user_account.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    organization_id: Mapped[UUID] = mapped_column(
        ForeignKey("organization.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[str] = mapped_column(String(50), nullable=False, default="user")  # "admin" or "user"

    # Relationships
    user: Mapped["User"] = relationship(back_populates="organizations")
    organization: Mapped[Organization] = relationship(back_populates="members")

    __table_args__ = (Index("ix_user_organization_user_organization", "user_id", "organization_id", unique=True),)
