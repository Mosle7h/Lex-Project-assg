from typing import Sequence
from uuid import UUID

from fastapi import Depends, UploadFile

# from aralects.models.curriculum.model import Project
# from aralects.models.curriculum.schema import ProjectCreate, ProjectUpdate
from aralects.models.learning_concept.schema import (
    ConceptFlagCreate,
    ConceptProjectCreate,
    ConceptProjectCreateResult,
    ConceptProjectRead,
    ConceptProjectUpdate,
    ExportConceptGroup,
    ImportConceptsResult,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.concept_project import ConceptProjectRepository
from aralects.services.concept_flag import ConceptFlagService
from aralects.services.learning_concept import LearningConceptService
from aralects.services.organization import OrganizationService


class ConceptProjectService:
    project_repo: ConceptProjectRepository
    concept_service: LearningConceptService
    flag_service: ConceptFlagService
    org_service: OrganizationService

    def __init__(
        self,
        project_repo: ConceptProjectRepository = Depends(ConceptProjectRepository),
        concept_service: LearningConceptService = Depends(LearningConceptService),
        flag_service: ConceptFlagService = Depends(ConceptFlagService),
        org_service: OrganizationService = Depends(OrganizationService),
    ) -> None:
        self.project_repo = project_repo
        self.concept_service = concept_service
        self.flag_service = flag_service
        self.org_service = org_service

    async def list_projects(self, session: AsyncSession, organization_id: UUID) -> Sequence[ConceptProjectRead]:
        projects = await self.project_repo.list_projects_by_organization(session, organization_id)
        return [ConceptProjectRead.model_validate(project) for project in projects]

    async def create_project(
        self: "ConceptProjectService",
        session: AsyncSession,
        organization_id: UUID,
        name: str,
        system_prompt: str | None,
        import_json_file: UploadFile | None,
        accept_uuids: bool = False,
    ) -> ConceptProjectCreateResult:
        project_data = ConceptProjectCreate(name=name, system_prompt=system_prompt, organization_id=organization_id)
        project = await self.project_repo.create(session, project_data)
        project_read = ConceptProjectRead.model_validate(project)

        # Create default concept flags for the new project
        await self._create_default_flags(session, project.id)

        if import_json_file is None:
            return ConceptProjectCreateResult(project=project_read, import_result=None)
        imported_concepts = await self.concept_service.import_concepts_json(
            session, project.id, import_json_file, accept_uuids
        )
        return ConceptProjectCreateResult(project=project_read, import_result=imported_concepts)

    async def get_project(self, session: AsyncSession, project_id: UUID) -> ConceptProjectRead:
        project = await self.project_repo.get_by_uuid(session, project_id)
        return ConceptProjectRead.model_validate(project)

    async def export_project(
        self, session: AsyncSession, project_id: UUID, with_formatting: bool = True
    ) -> list[ExportConceptGroup]:
        export_data = await self.project_repo.export_project(session, project_id, with_formatting)
        return export_data

    async def update_project(
        self, session: AsyncSession, project_id: UUID, data: ConceptProjectUpdate
    ) -> ConceptProjectRead:
        project = await self.project_repo.update_by_uuid(session, project_id, data)
        return ConceptProjectRead.model_validate(project)

    async def bulk_update_concepts(
        self, session: AsyncSession, project_id: UUID, file: UploadFile
    ) -> ImportConceptsResult:
        result = await self.concept_service.bulk_update_concepts(session, project_id, file)
        return ImportConceptsResult.model_validate(result)

    async def delete_project(self, session: AsyncSession, project_id: UUID) -> None:
        await self.project_repo.delete_by_uuid(session, project_id)

    async def _create_default_flags(self, session: AsyncSession, project_id: UUID) -> None:
        """Create default concept flags for a new project."""
        default_flags = ["IN PROGRESS", "CHECK", "DONE"]

        for flag_name in default_flags:
            flag_data = ConceptFlagCreate(project_id=project_id, name=flag_name)
            await self.flag_service.create_concept_flag(session, flag_data)
