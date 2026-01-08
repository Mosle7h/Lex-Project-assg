from typing import Sequence
from uuid import UUID

from fastapi import Depends, UploadFile

from aralects.models.language_phrase.schema import (
    ImportPhrasesResult,
    PhraseFlagCreate,
    PhraseProjectCreate,
    PhraseProjectRead,
    PhraseProjectUpdate,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.phrase_project import PhraseProjectRepository
from aralects.services.language_phrase import LanguagePhraseService
from aralects.services.organization import OrganizationService
from aralects.services.phrase_flag import PhraseFlagService


class PhraseProjectService:
    project_repo: PhraseProjectRepository
    phrase_service: LanguagePhraseService
    flag_service: PhraseFlagService
    org_service: OrganizationService

    def __init__(
        self,
        project_repo: PhraseProjectRepository = Depends(PhraseProjectRepository),
        phrase_service: LanguagePhraseService = Depends(LanguagePhraseService),
        flag_service: PhraseFlagService = Depends(PhraseFlagService),
        org_service: OrganizationService = Depends(OrganizationService),
    ) -> None:
        self.project_repo = project_repo
        self.phrase_service = phrase_service
        self.flag_service = flag_service
        self.org_service = org_service

    async def list_projects(self, session: AsyncSession, organization_id: UUID) -> Sequence[PhraseProjectRead]:
        projects = await self.project_repo.list_projects_by_organization(session, organization_id)
        return [PhraseProjectRead.model_validate(project) for project in projects]

    async def create_project(self, session: AsyncSession, organization_id: UUID, name: str) -> PhraseProjectRead:
        project_data = PhraseProjectCreate(name=name, organization_id=organization_id)
        project = await self.project_repo.create(session, project_data)
        project_read = PhraseProjectRead.model_validate(project)

        # Create default phrase flags for the new project
        await self._create_default_flags(session, project.id)

        return project_read

    async def get_project(self, session: AsyncSession, project_id: UUID) -> PhraseProjectRead:
        project = await self.project_repo.get_by_uuid(session, project_id)
        return PhraseProjectRead.model_validate(project)

    async def export_project(self, session: AsyncSession, project_id: UUID) -> list[dict]:
        export_data = await self.project_repo.export_project(session, project_id)
        return export_data

    async def update_project(
        self, session: AsyncSession, project_id: UUID, data: PhraseProjectUpdate
    ) -> PhraseProjectRead:
        project = await self.project_repo.update_by_uuid(session, project_id, data)
        return PhraseProjectRead.model_validate(project)

    async def bulk_update_phrases(
        self, session: AsyncSession, project_id: UUID, file: UploadFile
    ) -> ImportPhrasesResult:
        result = await self.phrase_service.bulk_update_phrases(session, project_id, file)
        return ImportPhrasesResult.model_validate(result)

    async def delete_project(self, session: AsyncSession, project_id: UUID) -> None:
        await self.project_repo.delete_by_uuid(session, project_id)

    async def _create_default_flags(self, session: AsyncSession, project_id: UUID) -> None:
        """Create default phrase flags for a new project."""
        default_flags = ["IN PROGRESS", "CHECK", "DONE"]

        for flag_name in default_flags:
            flag_data = PhraseFlagCreate(project_id=project_id, name=flag_name)
            await self.flag_service.create_phrase_flag(session, flag_data)
