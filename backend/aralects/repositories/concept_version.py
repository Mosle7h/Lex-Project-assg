from __future__ import annotations
from typing import Sequence
from uuid import UUID

from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import ConceptVersion  # LearningConcept,
from aralects.models.learning_concept.schema import (
    # LearningConceptCreate,
    # LearningConceptUpdate,
    ConceptVersionCreate,
    ConceptVersionUpdate,
)
from aralects.repositories.base import BaseRepository


class ConceptVersionRepository(BaseRepository[ConceptVersion, ConceptVersionCreate, ConceptVersionUpdate]):
    @property
    def model(self) -> type[ConceptVersion]:
        return ConceptVersion

    async def get_latest_version(self, session: AsyncSession, concept_id: UUID) -> ConceptVersion:
        stmt = (
            select(ConceptVersion)
            .where(ConceptVersion.learning_concept_id == concept_id)
            .order_by(ConceptVersion.version_id.desc())
            .limit(1)
        )
        return await self.first(session, stmt)

    async def get_all_versions(self, session: AsyncSession, concept_id: UUID) -> Sequence[ConceptVersion]:
        stmt = select(ConceptVersion).where(ConceptVersion.learning_concept_id == concept_id)
        return await self.list(session, stmt)

    async def delete_latest_version(self, session: AsyncSession, concept_id: UUID) -> ConceptVersion:
        """
        Delete the latest version for the given learning concept and return the deleted version's data
        (as it existed before deletion) for logging purposes.
        """
        latest = await self.get_latest_version(session, concept_id)
        stmt = delete(ConceptVersion).where(
            ConceptVersion.learning_concept_id == concept_id,
            ConceptVersion.version_id == latest.version_id,
        )
        await self.delete_one(session, stmt)
        return latest

    # # Search concepts by name/description
    # async def search(self, session: AsyncSession, query: str, limit: int = 20) -> Sequence[Concept]:
    #     ilike_pattern = f"%{query}%"
    #     stmt: Select = (
    #         select(Concept)
    #         .where(or_(Concept.name.ilike(ilike_pattern), Concept.description.ilike(ilike_pattern)))
    #         .order_by(Concept.created_at.desc())
    #         .limit(limit)
    #     )
    #     return await self.list(session, stmt)
