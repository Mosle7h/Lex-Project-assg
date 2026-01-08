import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse

from aralects.models.language_function.schema import (
    FunctionLevelProjectRead,
    FunctionLevelProjectUpdate,
    FunctionProjectCreateResult,
    LevelRead,
)
from aralects.models.user.model import User
from aralects.repositories.base import AsyncSession, get_session
from aralects.repositories.function_project import FunctionProjectRepository
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.function_project import FunctionProjectService
from aralects.services.level import LevelService
from aralects.services.organization import OrganizationService
from aralects.utils.auth import get_current_user, require_active_organization

router = APIRouter(prefix="/function-project", tags=["Language Functions"])

logger = logging.getLogger(__name__)


@router.get("")
async def list_projects(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[FunctionProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[FunctionLevelProjectRead]:
    logger.info("Listing Function projects")
    await org_service.check_user_access(session, current_user.id, organization_id)
    projects = await project_service.list_projects(session, organization_id)
    return SuccessListResponse(data=projects)


@router.post("")
async def create_project(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[FunctionProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
    name: str = Form(..., max_length=255),
    concept_project_id: UUID | None = Form(None),
    import_json_file: Annotated[UploadFile | None, File(media_type="application/json")] = None,
) -> SuccessResponse[FunctionProjectCreateResult]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project = await project_service.create_project(session, organization_id, name, concept_project_id, import_json_file)
    return SuccessResponse(data=project)


@router.get("/{project_id}")
async def get_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[FunctionProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[FunctionLevelProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = FunctionProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    return SuccessResponse(data=FunctionLevelProjectRead.model_validate(project))


@router.put("/{project_id}")
async def update_project(
    project_id: UUID,
    payload: FunctionLevelProjectUpdate,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[FunctionProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[FunctionLevelProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = FunctionProjectRepository()
    project_db = await project_repo.get_by_uuid(session, project_id)
    if project_db.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    project = await project_service.update_project(session, project_id, payload)
    return SuccessResponse(data=project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[FunctionProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> None:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = FunctionProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    await project_service.delete_project(session, project_id)


@router.get("/{project_id}/concepts-ids")
async def list_associated_learning_concept_ids(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[FunctionProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[UUID]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = FunctionProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    concepts = await project_service.list_associated_learning_concept_ids(session, project_id)
    return SuccessListResponse(data=concepts)


@router.get("/{project_id}/levels")
async def list_levels(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    level_service: Annotated[LevelService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[LevelRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = FunctionProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    levels = await level_service.list_levels(session, project_id)
    return SuccessListResponse(data=levels)


@router.get("/{project_id}/export")
async def export_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[FunctionProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> JSONResponse:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = FunctionProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    export_data = await project_service.export_project(session, project_id)
    return JSONResponse(content=export_data)
