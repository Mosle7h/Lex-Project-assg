from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import ConceptFlag
from aralects.models.learning_concept.schema import ConceptFlagCreate, ConceptFlagUpdate
from aralects.repositories.base import BaseRepository

class ConceptFlagRepository(BaseRepository[ConceptFlag, ConceptFlagCreate, ConceptFlagUpdate]):
    @property
    def model(self) -> type[ConceptFlag]:
        return ConceptFlag

    async def list_concept_flags(self, session: AsyncSession, concept_project_id: UUID) -> Sequence[ConceptFlag]:
        stmt = select(ConceptFlag).filter_by(project_id=concept_project_id)
        return await self.list(session, stmt)
