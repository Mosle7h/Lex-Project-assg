from typing import Annotated, Sequence
from uuid import UUID

from fastapi import Depends

from aralects.models.sentences.schema import (
    ExportSentencesResult,
    SentenceFlagCreate,
    SentenceProjectCreate,
    SentenceProjectRead,
    SentenceProjectUpdate,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.sentence_project import SentenceProjectRepository
from aralects.services.organization import OrganizationService
from aralects.services.sentence_flag import SentenceFlagService


class SentenceProjectService:
    project_repo: SentenceProjectRepository
    flag_service: SentenceFlagService
    org_service: OrganizationService

    def __init__(
        self,
        project_repo: Annotated[SentenceProjectRepository, Depends(SentenceProjectRepository)],
        flag_service: Annotated[SentenceFlagService, Depends(SentenceFlagService)],
        org_service: OrganizationService = Depends(OrganizationService),
    ) -> None:
        self.project_repo = project_repo
        self.flag_service = flag_service
        self.org_service = org_service

    async def list_projects(self, session: AsyncSession, organization_id: UUID) -> Sequence[SentenceProjectRead]:
        projects = await self.project_repo.list_projects_by_organization(session, organization_id)
        return [SentenceProjectRead.model_validate(project) for project in projects]

    async def create_project(
        self, session: AsyncSession, organization_id: UUID, data: SentenceProjectCreate
    ) -> SentenceProjectRead:
        # Add organization_id to the create data
        create_data = SentenceProjectCreate(name=data.name, organization_id=organization_id)
        project = await self.project_repo.create(session, create_data)

        # Create default sentence flags for the new project
        await self._create_default_flags(session, project.id)

        return SentenceProjectRead.model_validate(project)

    async def get_project(self, session: AsyncSession, project_id: UUID) -> SentenceProjectRead:
        project = await self.project_repo.get_by_uuid(session, project_id)
        return SentenceProjectRead.model_validate(project)

    async def update_project(
        self, session: AsyncSession, project_id: UUID, data: SentenceProjectUpdate
    ) -> SentenceProjectRead:
        project = await self.project_repo.update_by_uuid(session, project_id, data)
        return SentenceProjectRead.model_validate(project)

    async def delete_project(self, session: AsyncSession, project_id: UUID) -> None:
        await self.project_repo.delete_by_uuid(session, project_id)

    async def _create_default_flags(self, session: AsyncSession, project_id: UUID) -> None:
        """Create default sentence flags for a new project."""
        default_flags = ["IN PROGRESS", "CHECK", "DONE"]

        for flag_name in default_flags:
            flag_data = SentenceFlagCreate(project_id=project_id, name=flag_name)
            await self.flag_service.create_sentence_flag(session, flag_data)

    async def export_project(self, session: AsyncSession, project_id: UUID) -> list[ExportSentencesResult]:
        return await self.project_repo.export_project_sentences(session, project_id)
