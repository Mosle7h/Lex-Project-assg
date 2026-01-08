import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import JSONResponse

from aralects.models.learning_concept.schema import (
    ConceptFlagRead,
    ConceptGroupRead,
    ConceptProjectCreateResult,
    ConceptProjectRead,
    ConceptProjectUpdate,
    EnrichedLearningConceptRead,
    ImportConceptsResult,
)
from aralects.models.user.model import User
from aralects.repositories.base import AsyncSession, get_session
from aralects.repositories.concept_project import ConceptProjectRepository
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.concept_flag import ConceptFlagService
from aralects.services.concept_group import ConceptGroupService
from aralects.services.concept_project import ConceptProjectService
from aralects.services.learning_concept import LearningConceptService
from aralects.services.organization import OrganizationService
from aralects.utils.auth import get_current_user, require_active_organization

router = APIRouter(prefix="/concept-project", tags=["Learning Concepts"])

logger = logging.getLogger(__name__)


@router.get("")
async def list_projects(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[ConceptProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[ConceptProjectRead]:
    logger.info("Listing Concept projects")
    await org_service.check_user_access(session, current_user.id, organization_id)
    projects = await project_service.list_projects(session, organization_id)
    return SuccessListResponse(data=projects)


@router.post("")
async def create_project(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[ConceptProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
    name: str = Form(..., max_length=255),
    system_prompt: str | None = Form(None),
    import_json_file: Annotated[UploadFile | None, File(content_type="application/json")] = None,
) -> SuccessResponse[ConceptProjectCreateResult]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project = await project_service.create_project(session, organization_id, name, system_prompt, import_json_file)
    return SuccessResponse(data=project)


@router.get("/{project_id}")
async def get_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[ConceptProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[ConceptProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project = await project_service.get_project(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    return SuccessResponse(data=project)


@router.get("/{project_id}/concepts")
async def list_concepts(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    concept_service: Annotated[LearningConceptService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
    offset: int = Query(0, ge=0),
) -> SuccessListResponse[EnrichedLearningConceptRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = ConceptProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    concepts = await concept_service.list_by_project_enriched(session, project_id, offset)
    return SuccessListResponse(data=concepts)


@router.get("/{project_id}/concept-groups")
async def list_concept_groups(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    concept_group_service: Annotated[ConceptGroupService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[ConceptGroupRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = ConceptProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    concept_groups = await concept_group_service.list_concept_groups(session, project_id)
    return SuccessListResponse(data=concept_groups)


@router.get("/{project_id}/concept-flags")
async def list_concept_flags(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    concept_flag_service: Annotated[ConceptFlagService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[ConceptFlagRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = ConceptProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    concept_flags = await concept_flag_service.list_concept_flags(session, project_id)
    return SuccessListResponse(data=concept_flags)


@router.put("/{project_id}")
async def update_project(
    project_id: UUID,
    project_update: ConceptProjectUpdate,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[ConceptProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[ConceptProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = ConceptProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    project = await project_service.update_project(session, project_id, project_update)
    return SuccessResponse(data=project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[ConceptProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> None:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = ConceptProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    await project_service.delete_project(session, project_id)


@router.get("/{project_id}/export")
async def export_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[ConceptProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
    with_formatting: bool = True,
) -> JSONResponse:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = ConceptProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    export_data = await project_service.export_project(session, project_id, with_formatting)
    return JSONResponse(content=export_data)


@router.post("/{project_id}/bulk-update")
async def bulk_update_concepts(
    project_id: UUID,
    json_file: Annotated[UploadFile, File(content_type="application/json")],
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[ConceptProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[ImportConceptsResult]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = ConceptProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    result = await project_service.bulk_update_concepts(session, project_id, json_file)
    return SuccessResponse(data=result)
