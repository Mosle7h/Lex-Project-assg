from typing import Sequence
from uuid import UUID

from fastapi import Depends, UploadFile

from aralects.models.language_function.schema import (
    ExportedFunctionProject,
    FunctionLevelProjectCreate,
    FunctionLevelProjectRead,
    FunctionLevelProjectUpdate,
    FunctionProjectCreateResult,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.function_project import FunctionProjectRepository
from aralects.services.language_function import LanguageFunctionService
from aralects.services.organization import OrganizationService


class FunctionProjectService:
    project_repo: FunctionProjectRepository
    language_function_service: LanguageFunctionService
    org_service: OrganizationService

    def __init__(
        self,
        project_repo: FunctionProjectRepository = Depends(FunctionProjectRepository),
        language_function_service: LanguageFunctionService = Depends(LanguageFunctionService),
        org_service: OrganizationService = Depends(OrganizationService),
    ) -> None:
        self.project_repo = project_repo
        self.language_function_service = language_function_service
        self.org_service = org_service

    async def list_projects(self, session: AsyncSession, organization_id: UUID) -> Sequence[FunctionLevelProjectRead]:
        projects = await self.project_repo.list_projects_by_organization(session, organization_id)
        return [FunctionLevelProjectRead.model_validate(project) for project in projects]

    async def list_associated_learning_concept_ids(self, session: AsyncSession, project_id: UUID) -> Sequence[UUID]:
        return await self.project_repo.list_associated_learning_concept_ids(session, project_id)

    async def create_project(
        self,
        session: AsyncSession,
        organization_id: UUID,
        name: str,
        concept_project_id: UUID | None,
        import_json_file: UploadFile | None,
    ) -> FunctionProjectCreateResult:
        project_data = FunctionLevelProjectCreate(
            name=name, concept_project_id=concept_project_id, organization_id=organization_id
        )
        project = await self.project_repo.create(session, project_data)
        project_read = FunctionLevelProjectRead.model_validate(project)
        import_result = None
        if import_json_file:
            import_result = await self.language_function_service.import_functions(
                session, project.id, concept_project_id, import_json_file
            )
        return FunctionProjectCreateResult(project=project_read, import_result=import_result)

    async def get_project(self, session: AsyncSession, project_id: UUID) -> FunctionLevelProjectRead:
        project = await self.project_repo.get_by_uuid(session, project_id)
        return FunctionLevelProjectRead.model_validate(project)

    async def export_project(self, session: AsyncSession, project_id: UUID) -> ExportedFunctionProject:
        export_data = await self.project_repo.export_project(session, project_id)
        return export_data

    async def update_project(
        self, session: AsyncSession, project_id: UUID, data: FunctionLevelProjectUpdate
    ) -> FunctionLevelProjectRead:
        # Get the project and compare IDs
        project = await self.project_repo.get_by_uuid(session, project_id)
        old_concept_project_id = project.concept_project_id

        # Update the project
        updated_project = await self.project_repo.update_by_uuid(session, project_id, data)

        # If the concept_project_id changed, delete related associations
        if old_concept_project_id and old_concept_project_id != data.concept_project_id:
            function_ids = await self.project_repo.get_related_language_functions_ids(session, project_id)

            if function_ids:
                await self.language_function_service.language_function_repo.delete_function_associations(
                    session, function_ids
                )

        return FunctionLevelProjectRead.model_validate(updated_project)

    async def delete_project(self, session: AsyncSession, project_id: UUID) -> None:
        await self.project_repo.delete_by_uuid(session, project_id)
