from typing import Sequence
from uuid import UUID

from fastapi import Depends

# from aralects.models.curriculum.model import Project
# from aralects.models.curriculum.schema import ProjectCreate, ProjectUpdate
from aralects.models.learning_concept.schema import (
    ConceptGroupCreate,
    ConceptGroupRead,
    ConceptGroupUpdate,
    EnrichedLearningConceptRead,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.concept_group import ConceptGroupRepository


class ConceptGroupService:
    group_repo: ConceptGroupRepository

    def __init__(self, group_repo: ConceptGroupRepository = Depends(ConceptGroupRepository)) -> None:
        self.group_repo = group_repo

    async def list_concept_groups(self, session: AsyncSession, concept_project_id: UUID) -> Sequence[ConceptGroupRead]:
        groups = await self.group_repo.list_concept_groups(session, concept_project_id)
        return [ConceptGroupRead.model_validate(group) for group in groups]

    async def create_concept_group(self, session: AsyncSession, data: ConceptGroupCreate) -> ConceptGroupRead:
        group = await self.group_repo.create_concept_group(session, data)
        return ConceptGroupRead.model_validate(group)

    async def update_concept_group(
        self, session: AsyncSession, group_id: UUID, data: ConceptGroupUpdate
    ) -> ConceptGroupRead:
        group = await self.group_repo.update_by_uuid(session, group_id, data)
        return ConceptGroupRead.model_validate(group)

    async def delete_concept_group(self, session: AsyncSession, group_id: UUID) -> None:
        await self.group_repo.delete_by_uuid(session, group_id)

    async def list_learning_concepts(
        self, session: AsyncSession, group_id: UUID
    ) -> Sequence[EnrichedLearningConceptRead]:
        group = await self.group_repo.get_with_learning_concepts(session, group_id)
        return [EnrichedLearningConceptRead.from_concept(concept) for concept in group.learning_concepts]


#     async def update_project(self, session: AsyncSession, project_id: UUID, data: ProjectUpdate) -> Project:
#         return await self.project_repo.update_by_uuid(session, project_id, data)

#     async def delete_project(self, session: AsyncSession, project_id: UUID) -> None:
#         await self.project_repo.delete_by_uuid(session, project_id)
