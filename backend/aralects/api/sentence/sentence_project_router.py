from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse

from aralects.models.sentences.schema import (
    ImportSentencesResult,
    SentenceFlagRead,
    SentenceProjectCreate,
    SentenceProjectRead,
    SentenceProjectUpdate,
    SentenceRead,
)
from aralects.models.user.model import User
from aralects.repositories.base import AsyncSession, get_session
from aralects.repositories.sentence_project import SentenceProjectRepository
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.organization import OrganizationService
from aralects.services.sentence import SentenceService
from aralects.services.sentence_flag import SentenceFlagService
from aralects.services.sentence_project import SentenceProjectService
from aralects.utils.auth import get_current_user, require_active_organization

router = APIRouter(prefix="/sentence-project", tags=["Sentences"])


@router.get("")
async def list_projects(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[SentenceProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[SentenceProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    projects = await project_service.list_projects(session, organization_id)
    return SuccessListResponse(data=projects)


@router.post("")
async def create_project(
    project_create: SentenceProjectCreate,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[SentenceProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[SentenceProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project = await project_service.create_project(session, organization_id, project_create)
    return SuccessResponse(data=project)


@router.get("/{project_id}")
async def get_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[SentenceProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[SentenceProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = SentenceProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    return SuccessResponse(data=SentenceProjectRead.model_validate(project))


@router.put("/{project_id}")
async def update_project(
    project_id: UUID,
    project_update: SentenceProjectUpdate,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[SentenceProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[SentenceProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = SentenceProjectRepository()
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
    project_service: Annotated[SentenceProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> None:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = SentenceProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    await project_service.delete_project(session, project_id)


@router.get("/{project_id}/sentence-flags")
async def list_sentence_flags(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    sentence_flag_service: Annotated[SentenceFlagService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[SentenceFlagRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = SentenceProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    flags = await sentence_flag_service.list_sentence_flags(session, project_id)
    return SuccessListResponse(data=flags)


@router.get("/{project_id}/sentences")
async def list_sentences_for_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    sentence_service: Annotated[SentenceService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[SentenceRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = SentenceProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    sentences = await sentence_service.list_sentences(session, project_id)
    return SuccessListResponse(data=sentences)


@router.post("/{project_id}/import")
async def import_sentences(
    project_id: UUID,
    file: Annotated[UploadFile, File(content_type="application/json")],
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    sentence_service: Annotated[SentenceService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[ImportSentencesResult]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = SentenceProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    sentences = await sentence_service.import_sentences(session, project_id, file)
    return SuccessResponse(data=sentences)


@router.get("/{project_id}/export")
async def export_sentences(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[SentenceProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> JSONResponse:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = SentenceProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization")
    sentences = await project_service.export_project(session, project_id)
    return JSONResponse(content=sentences)
