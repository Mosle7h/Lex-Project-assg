from typing import Sequence
from uuid import UUID

from fastapi import Depends, HTTPException, status

from aralects.models.organization.schema import (
    AddMemberRequest,
    OrganizationCreate,
    OrganizationMemberRead,
    OrganizationRead,
    OrganizationUpdate,
    UpdateMemberRoleRequest,
)
from aralects.repositories.base import AsyncSession, NotFoundError
from aralects.repositories.organization import OrganizationRepository, UserOrganizationRepository


class OrganizationService:
    org_repo: OrganizationRepository
    user_org_repo: UserOrganizationRepository

    def __init__(
        self,
        org_repo: OrganizationRepository = Depends(OrganizationRepository),
        user_org_repo: UserOrganizationRepository = Depends(UserOrganizationRepository),
    ) -> None:
        self.org_repo = org_repo
        self.user_org_repo = user_org_repo

    async def list_user_organizations(self, session: AsyncSession, user_id: UUID) -> Sequence[OrganizationRead]:
        """List all organizations a user belongs to."""
        orgs = await self.org_repo.list_user_organizations(session, user_id)
        return [OrganizationRead.model_validate(org) for org in orgs]

    async def create_organization(
        self, session: AsyncSession, user_id: UUID, data: OrganizationCreate
    ) -> OrganizationRead:
        """Create a new organization and add creator as admin."""
        org = await self.org_repo.create(session, data)
        # Add creator as admin
        await self.user_org_repo.add_member(session, user_id, org.id, role="admin")
        return OrganizationRead.model_validate(org)

    async def get_organization(self, session: AsyncSession, org_id: UUID) -> OrganizationRead:
        """Get organization details."""
        org = await self.org_repo.get_by_uuid(session, org_id)
        return OrganizationRead.model_validate(org)

    async def update_organization(
        self, session: AsyncSession, org_id: UUID, user_id: UUID, data: OrganizationUpdate
    ) -> OrganizationRead:
        """Update organization (admin only)."""
        await self.check_user_is_admin(session, user_id, org_id)
        org = await self.org_repo.update_by_uuid(session, org_id, data)
        return OrganizationRead.model_validate(org)

    async def delete_organization(self, session: AsyncSession, org_id: UUID, user_id: UUID) -> None:
        """Delete organization (admin only)."""
        await self.check_user_is_admin(session, user_id, org_id)
        await self.org_repo.delete_by_uuid(session, org_id)

    async def list_members(
        self, session: AsyncSession, org_id: UUID, user_id: UUID
    ) -> Sequence[OrganizationMemberRead]:
        """List organization members (admin only)."""
        await self.check_user_is_admin(session, user_id, org_id)
        memberships = await self.user_org_repo.list_organization_members(session, org_id)
        return [
            OrganizationMemberRead(
                user_id=membership.user_id,
                organization_id=membership.organization_id,
                role=membership.role,
                user_email=membership.user.email,
                user_name=membership.user.name,
                created_at=membership.created_at,
            )
            for membership in memberships
        ]

    async def add_member(
        self, session: AsyncSession, org_id: UUID, user_id: UUID, request: AddMemberRequest
    ) -> OrganizationMemberRead:
        """Add a member to organization (admin only)."""
        await self.check_user_is_admin(session, user_id, org_id)
        # Find user by email
        target_user = await self.user_org_repo.get_user_by_email(session, request.user_email)
        if not target_user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        # Add as regular user by default
        membership = await self.user_org_repo.add_member(session, target_user.id, org_id, role="user")
        return OrganizationMemberRead(
            user_id=membership.user_id,
            organization_id=membership.organization_id,
            role=membership.role,
            user_email=target_user.email,
            user_name=target_user.name,
            created_at=membership.created_at,
        )

    async def remove_member(self, session: AsyncSession, org_id: UUID, user_id: UUID, target_user_id: UUID) -> None:
        """Remove a member from organization (admin only)."""
        await self.check_user_is_admin(session, user_id, org_id)
        await self.user_org_repo.remove_member(session, target_user_id, org_id)

    async def update_member_role(
        self,
        session: AsyncSession,
        org_id: UUID,
        user_id: UUID,
        target_user_id: UUID,
        request: UpdateMemberRoleRequest,
    ) -> OrganizationMemberRead:
        """Update member role (admin only)."""
        await self.check_user_is_admin(session, user_id, org_id)
        if request.role not in ["admin", "user"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Role must be 'admin' or 'user'")
        await self.user_org_repo.update_member_role(session, target_user_id, org_id, request.role)
        # Reload with user relationship
        membership = await self.user_org_repo.get_membership(session, target_user_id, org_id)
        if not membership:
            raise NotFoundError("Membership not found")
        return OrganizationMemberRead(
            user_id=membership.user_id,
            organization_id=membership.organization_id,
            role=membership.role,
            user_email=membership.user.email,
            user_name=membership.user.name,
            created_at=membership.created_at,
        )

    async def check_user_access(self, session: AsyncSession, user_id: UUID, organization_id: UUID) -> None:
        """Check if user has access to organization, raise exception if not."""
        has_access = await self.user_org_repo.check_user_access(session, user_id, organization_id)
        if not has_access:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User does not have access to this organization",
            )

    async def check_user_is_admin(self, session: AsyncSession, user_id: UUID, organization_id: UUID) -> None:
        """Check if user is admin of organization, raise exception if not."""
        is_admin = await self.user_org_repo.check_user_is_admin(session, user_id, organization_id)
        if not is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User is not an admin of this organization",
            )
