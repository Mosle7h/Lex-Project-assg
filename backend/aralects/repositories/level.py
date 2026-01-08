from typing import Sequence
from uuid import UUID

from sqlalchemy import select, func, update
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import Level
from aralects.models.language_function.model import LanguageFunction
from aralects.models.language_function.schema import (
    LevelCreate,
    LevelCreateWithOrderIndex,
    LevelUpdate,
)
from aralects.repositories.base import BaseRepository


class LevelRepository(BaseRepository[Level, LevelCreate, LevelUpdate]):
    @property
    def model(self) -> type[Level]:
        return Level

    async def get_next_order_index(self, session: AsyncSession, project_id: UUID) -> float:
        result = await session.execute(select(func.max(Level.order_index)).where(Level.project_id == project_id))
        max_index = result.scalar() or 0
        return max_index + 10.0

    async def create_level(self, session: AsyncSession, data: LevelCreate) -> Level:
        order_index = await self.get_next_order_index(session, data.project_id)
        model_data = data.model_dump()
        model_data["order_index"] = order_index
        return await self.create(session, LevelCreateWithOrderIndex(**model_data))

    async def rebalance_order_indices(self, session: AsyncSession, project_id: UUID) -> None:
        result = await session.execute(
            select(Level).where(Level.project_id == project_id).order_by(Level.order_index.asc())
        )
        levels = result.scalars().all()
        SPACING = 10.0

        # First pass: Set all order_indices to temporary negative values to avoid conflicts
        for i, level in enumerate(levels):
            level.order_index = -(i + 1)
        await session.flush()

        # Second pass: Set the final order_indices
        for i, level in enumerate(levels):
            new_index = (i + 1) * SPACING
            level.order_index = new_index
        await session.flush()

    async def update_by_uuid(self, session: AsyncSession, record_id: UUID, data: LevelUpdate) -> Level:
        """
        Update a Level by id. Handles order_index and regular fields.
        Proactively handles order_index conflicts by checking and rebalancing before update.
        """
        values = data.model_dump(exclude_unset=True)

        # If we're updating order_index, check for conflicts proactively
        if "order_index" in values:
            level = await self.get_by_uuid(session, record_id)

            # Check if the new order_index conflicts with existing levels
            existing_level_with_order = await session.execute(
                select(Level).where(
                    Level.project_id == level.project_id,
                    Level.order_index == values["order_index"],
                    Level.id != record_id,
                )
            )

            if existing_level_with_order.scalar_one_or_none() is not None:
                # Conflict detected, rebalance and assign new order_index
                await self.rebalance_order_indices(session, level.project_id)
                data.order_index = await self.get_next_order_index(session, level.project_id)

        return await super().update_by_uuid(session, record_id, data)

    async def list_levels(self, session: AsyncSession, function_project_id: UUID) -> Sequence[Level]:
        stmt = select(Level).filter_by(project_id=function_project_id)
        return await self.list_unique(session, stmt)

    async def get_with_functions(self, session: AsyncSession, level_id: UUID) -> Level:
        stmt = (
            select(Level)
            .filter_by(id=level_id)
            .options(selectinload(Level.language_functions).joinedload(LanguageFunction.latest_version))
        )
        return await self.get_unique(session, stmt)
