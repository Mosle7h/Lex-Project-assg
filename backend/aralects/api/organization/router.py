from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status

from aralects.models.organization.schema import (
    ActiveOrganizationUpdate,
    AddMemberRequest,
    OrganizationCreate,
    OrganizationMemberRead,
    OrganizationRead,
    OrganizationUpdate,
    UpdateMemberRoleRequest,
)
from aralects.models.user.model import User
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.organization import OrganizationService
from aralects.utils.auth import get_current_user

router = APIRouter(prefix="/organization", tags=["Organizations"])


@router.get("")
async def list_user_organizations(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[OrganizationRead]:
    """List all organizations the current user belongs to."""
    orgs = await org_service.list_user_organizations(session, current_user.id)
    return SuccessListResponse(data=orgs)


@router.post("")
async def create_organization(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    org_data: OrganizationCreate,
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[OrganizationRead]:
    """Create a new organization and add creator as admin."""
    org = await org_service.create_organization(session, current_user.id, org_data)
    return SuccessResponse(data=org)


@router.get("/{org_id}")
async def get_organization(
    org_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[OrganizationRead]:
    """Get organization details."""
    # Check access
    await org_service.check_user_access(session, current_user.id, org_id)
    org = await org_service.get_organization(session, org_id)
    return SuccessResponse(data=org)


@router.put("/{org_id}")
async def update_organization(
    org_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    org_data: OrganizationUpdate,
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[OrganizationRead]:
    """Update organization (admin only)."""
    org = await org_service.update_organization(session, org_id, current_user.id, org_data)
    return SuccessResponse(data=org)


@router.delete("/{org_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_organization(
    org_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    org_service: Annotated[OrganizationService, Depends()],
) -> None:
    """Delete organization (admin only)."""
    await org_service.delete_organization(session, org_id, current_user.id)


@router.get("/{org_id}/members")
async def list_members(
    org_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessListResponse[OrganizationMemberRead]:
    """List organization members (admin only)."""
    members = await org_service.list_members(session, org_id, current_user.id)
    return SuccessListResponse(data=members)


@router.post("/{org_id}/members")
async def add_member(
    org_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    request: AddMemberRequest,
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[OrganizationMemberRead]:
    """Add a member to organization (admin only)."""
    member = await org_service.add_member(session, org_id, current_user.id, request)
    return SuccessResponse(data=member)


@router.delete("/{org_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_member(
    org_id: UUID,
    user_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    org_service: Annotated[OrganizationService, Depends()],
) -> None:
    """Remove a member from organization (admin only)."""
    await org_service.remove_member(session, org_id, current_user.id, user_id)


@router.put("/{org_id}/members/{user_id}/role")
async def update_member_role(
    org_id: UUID,
    user_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User, Depends(get_current_user)],
    request: UpdateMemberRoleRequest,
    org_service: Annotated[OrganizationService, Depends()],
) -> SuccessResponse[OrganizationMemberRead]:
    """Update member role (admin only)."""
    member = await org_service.update_member_role(session, org_id, current_user.id, user_id, request)
    return SuccessResponse(data=member)
