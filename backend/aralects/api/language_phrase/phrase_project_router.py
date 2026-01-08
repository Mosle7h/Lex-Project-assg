from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile, status, HTTPException
from fastapi.responses import JSONResponse

from aralects.models.language_phrase.schema import (
    ImportPhrasesResult,
    LanguagePhraseRead,
    PhraseFlagRead,
    PhraseGroupRead,
    PhraseProjectRead,
    PhraseProjectUpdate,
)
from aralects.models.user.model import User
from aralects.repositories.base import AsyncSession, get_session
from aralects.repositories.phrase_project import PhraseProjectRepository
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.language_phrase import LanguagePhraseService
from aralects.services.phrase_flag import PhraseFlagService
from aralects.services.phrase_group import PhraseGroupService
from aralects.services.phrase_project import PhraseProjectService
from aralects.services.organization import OrganizationService
from aralects.utils.auth import get_current_user, require_active_organization

router = APIRouter(prefix="/phrase-project", tags=["Language Phrases"])


@router.get("")
async def list_projects(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[PhraseProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[PhraseProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    projects = await project_service.list_projects(session, organization_id)
    return SuccessListResponse(data=projects)


@router.post("")
async def create_project(
    name: Annotated[str, Form(max_length=255)],
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[PhraseProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[PhraseProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project = await project_service.create_project(session, organization_id, name)
    return SuccessResponse(data=project)


@router.get("/{project_id}")
async def get_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[PhraseProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[PhraseProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    return SuccessResponse(data=PhraseProjectRead.model_validate(project))


@router.get("/{project_id}/phrases")
async def list_phrases(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    phrase_service: Annotated[LanguagePhraseService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[LanguagePhraseRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    phrases = await phrase_service.list_by_project(session, project_id)
    return SuccessListResponse(data=phrases)


@router.get("/{project_id}/phrase-groups")
async def list_phrase_groups(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    phrase_group_service: Annotated[PhraseGroupService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[PhraseGroupRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    groups = await phrase_group_service.list_phrase_groups(session, project_id)
    return SuccessListResponse(data=groups)


@router.get("/{project_id}/phrase-flags")
async def list_phrase_flags(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    phrase_flag_service: Annotated[PhraseFlagService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[PhraseFlagRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    flags = await phrase_flag_service.list_phrase_flags(session, project_id)
    return SuccessListResponse(data=flags)


@router.put("/{project_id}")
async def update_project(
    project_id: UUID,
    project_update: PhraseProjectUpdate,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[PhraseProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[PhraseProjectRead]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    project = await project_service.update_project(session, project_id, project_update)
    return SuccessResponse(data=project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[PhraseProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> None:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    await project_service.delete_project(session, project_id)


@router.get("/{project_id}/export")
async def export_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[PhraseProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> JSONResponse:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    export_data = await project_service.export_project(session, project_id)
    return JSONResponse(content=export_data)


@router.post("/{project_id}/bulk-update")
async def bulk_update_phrases(
    project_id: UUID,
    json_file: Annotated[UploadFile, File(content_type="application/json")],
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    organization_id: Annotated[UUID, Depends(require_active_organization)],
    project_service: Annotated[PhraseProjectService, Depends()],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[ImportPhrasesResult]:
    await org_service.check_user_access(session, current_user.id, organization_id)
    project_repo = PhraseProjectRepository()
    project = await project_repo.get_by_uuid(session, project_id)
    if project.organization_id != organization_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Project not found in active organization"
        )
    result = await project_service.bulk_update_phrases(session, project_id, json_file)
    return SuccessResponse(data=result)
