from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from aralects.models import Organization, User, UserOrganization
from aralects.models.organization.schema import (
    OrganizationCreate,
    OrganizationMemberRead,
    OrganizationRead,
    OrganizationUpdate,
    UserOrganizationCreate,
    UserOrganizationUpdate,
)
from aralects.repositories.base import BaseRepository, NotFoundError


class OrganizationRepository(BaseRepository[Organization, OrganizationCreate, OrganizationUpdate]):
    @property
    def model(self) -> type[Organization]:
        return Organization

    async def list_user_organizations(self, session: AsyncSession, user_id: UUID) -> Sequence[Organization]:
        """List all organizations a user belongs to."""
        stmt = select(Organization).join(UserOrganization).where(UserOrganization.user_id == user_id)
        return await self.list_unique(session, stmt)

    async def get_with_members(self, session: AsyncSession, org_id: UUID) -> Organization:
        """Get organization with members loaded."""
        stmt = (
            select(Organization)
            .where(Organization.id == org_id)
            .options(selectinload(Organization.members).selectinload(UserOrganization.user))
        )
        return await self.get_unique(session, stmt)


class UserOrganizationRepository(BaseRepository[UserOrganization, UserOrganizationCreate, UserOrganizationUpdate]):
    @property
    def model(self) -> type[UserOrganization]:
        return UserOrganization

    async def get_membership(
        self, session: AsyncSession, user_id: UUID, organization_id: UUID
    ) -> UserOrganization | None:
        """Get user's membership in an organization."""
        stmt = select(UserOrganization).where(
            UserOrganization.user_id == user_id,
            UserOrganization.organization_id == organization_id,
        )
        result = await session.execute(stmt)
        return result.scalar_one_or_none()

    async def check_user_access(self, session: AsyncSession, user_id: UUID, organization_id: UUID) -> bool:
        """Check if user has access to organization."""
        membership = await self.get_membership(session, user_id, organization_id)
        return membership is not None

    async def check_user_is_admin(self, session: AsyncSession, user_id: UUID, organization_id: UUID) -> bool:
        """Check if user is admin of organization."""
        membership = await self.get_membership(session, user_id, organization_id)
        return membership is not None and membership.role == "admin"

    async def list_organization_members(
        self, session: AsyncSession, organization_id: UUID
    ) -> Sequence[UserOrganization]:
        """List all members of an organization."""
        stmt = (
            select(UserOrganization)
            .where(UserOrganization.organization_id == organization_id)
            .options(selectinload(UserOrganization.user))
        )
        return await self.list_unique(session, stmt)

    async def add_member(
        self, session: AsyncSession, user_id: UUID, organization_id: UUID, role: str = "user"
    ) -> UserOrganization:
        """Add a user to an organization."""
        # Check if membership already exists
        existing = await self.get_membership(session, user_id, organization_id)
        if existing:
            raise ValueError("User is already a member of this organization")

        membership_data = UserOrganizationCreate(user_id=user_id, organization_id=organization_id, role=role)
        return await self.create(session, membership_data)

    async def remove_member(self, session: AsyncSession, user_id: UUID, organization_id: UUID) -> None:
        """Remove a user from an organization."""
        membership = await self.get_membership(session, user_id, organization_id)
        if not membership:
            raise NotFoundError("User is not a member of this organization")
        await self.delete_by_uuid(session, membership.id)

    async def update_member_role(
        self, session: AsyncSession, user_id: UUID, organization_id: UUID, role: str
    ) -> UserOrganization:
        """Update a user's role in an organization."""
        membership = await self.get_membership(session, user_id, organization_id)
        if not membership:
            raise NotFoundError("User is not a member of this organization")
        update_data = UserOrganizationUpdate(role=role)
        return await self.update_by_uuid(session, membership.id, update_data)

    async def get_user_by_email(self, session: AsyncSession, email: str) -> User | None:
        """Get user by email."""
        stmt = select(User).where(User.email == email)
        result = await session.execute(stmt)
        return result.scalar_one_or_none()
