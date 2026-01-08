from typing import Sequence
from uuid import UUID

from fastapi import Depends

# from aralects.models.curriculum.model import Project
# from aralects.models.curriculum.schema import ProjectCreate, ProjectUpdate
from aralects.models.learning_concept.schema import ConceptFlagCreate, ConceptFlagRead, ConceptFlagUpdate
from aralects.repositories.base import AsyncSession
from aralects.repositories.concept_flag import ConceptFlagRepository


class ConceptFlagService:
    flag_repo: ConceptFlagRepository

    def __init__(self, flag_repo: ConceptFlagRepository = Depends(ConceptFlagRepository)) -> None:
        self.flag_repo = flag_repo

    async def list_concept_flags(self, session: AsyncSession, concept_project_id: UUID) -> Sequence[ConceptFlagRead]:
        flags = await self.flag_repo.list_concept_flags(session, concept_project_id)
        return [ConceptFlagRead.model_validate(flag) for flag in flags]

    async def create_concept_flag(self, session: AsyncSession, data: ConceptFlagCreate) -> ConceptFlagRead:
        flag = await self.flag_repo.create(session, data)
        return ConceptFlagRead.model_validate(flag)

    async def update_concept_flag(
        self, session: AsyncSession, flag_id: UUID, data: ConceptFlagUpdate
    ) -> ConceptFlagRead:
        flag = await self.flag_repo.update_by_uuid(session, flag_id, data)
        return ConceptFlagRead.model_validate(flag)

    async def delete_concept_flag(self, session: AsyncSession, flag_id: UUID) -> None:
        await self.flag_repo.delete_by_uuid(session, flag_id)
