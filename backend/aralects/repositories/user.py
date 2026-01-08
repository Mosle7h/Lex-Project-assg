from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from aralects.models import User
from aralects.models.user.schema import UserCreate, UserCreatePlainPassword, UserRead, UserUpdate
from aralects.repositories.base import BaseRepository
from aralects.utils.auth import get_password_hash


class UserRepository(BaseRepository[User, UserCreate, UserUpdate]):
    @property
    def model(self) -> type[User]:
        return User

    async def create_user(self, session: AsyncSession, user_data: UserCreatePlainPassword) -> UserRead:
        user = UserCreate(
            email=user_data.email,
            name=user_data.name,
            hashed_password=get_password_hash(user_data.password),
        )
        user_db = await super().create(session, user)
        return UserRead(
            id=user_db.id,
            email=user_db.email,
            name=user_db.name,
            created_at=user_db.created_at,
            updated_at=user_db.updated_at,
        )

    async def get_with_active_org(self, session: AsyncSession, user_id: UUID) -> User:
        """Get user with active organization loaded."""
        stmt = select(User).where(User.id == user_id).options(selectinload(User.active_organization))
        return await self.get_unique(session, stmt)

    async def update_active_organization(
        self, session: AsyncSession, user_id: UUID, organization_id: UUID | None
    ) -> User:
        """Update user's active organization."""
        stmt = update(User).where(User.id == user_id).values(active_organization_id=organization_id).returning(User)
        result = await session.execute(stmt)
        return result.scalar_one()
