from typing import Sequence
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from aralects.models import PhraseGroup
from aralects.models.language_phrase.schema import (
    PhraseGroupCreate,
    PhraseGroupCreateWithOrderIndex,
    PhraseGroupUpdate,
)
from aralects.repositories.base import BaseRepository


class PhraseGroupRepository(BaseRepository[PhraseGroup, PhraseGroupCreate, PhraseGroupUpdate]):
    @property
    def model(self) -> type[PhraseGroup]:
        return PhraseGroup

    async def get_next_order_index(self, session: AsyncSession, project_id: UUID) -> float:
        result = await session.execute(
            select(func.max(PhraseGroup.order_index)).where(PhraseGroup.project_id == project_id)
        )
        max_index = result.scalar() or 0
        return max_index + 10.0

    async def create_phrase_group(self, session: AsyncSession, data: PhraseGroupCreate) -> PhraseGroup:
        order_index = await self.get_next_order_index(session, data.project_id)
        model_data = data.model_dump()
        model_data["order_index"] = order_index
        return await self.create(session, PhraseGroupCreateWithOrderIndex(**model_data))

    async def rebalance_order_indices(self, session: AsyncSession, project_id: UUID) -> None:
        result = await session.execute(
            select(PhraseGroup).where(PhraseGroup.project_id == project_id).order_by(PhraseGroup.order_index.asc())
        )
        phrase_groups = result.scalars().all()
        SPACING = 10.0

        # First pass: Set all order_indices to temporary negative values to avoid conflicts
        for i, phrase_group in enumerate(phrase_groups):
            phrase_group.order_index = -(i + 1)
        await session.flush()

        # Second pass: Set the final order_indices
        for i, phrase_group in enumerate(phrase_groups):
            new_index = (i + 1) * SPACING
            phrase_group.order_index = new_index
        await session.flush()

    async def update_by_uuid(self, session: AsyncSession, record_id: UUID, data: PhraseGroupUpdate) -> PhraseGroup:
        """
        Update a PhraseGroup by id. Handles order_index and regular fields.
        Proactively handles order_index conflicts by checking and rebalancing before update.
        """
        values = data.model_dump(exclude_unset=True)

        # If we're updating order_index, check for conflicts proactively
        if "order_index" in values:
            phrase_group = await self.get_by_uuid(session, record_id)

            # Check if the new order_index conflicts with existing groups
            existing_group_with_order = await session.execute(
                select(PhraseGroup).where(
                    PhraseGroup.project_id == phrase_group.project_id,
                    PhraseGroup.order_index == values["order_index"],
                    PhraseGroup.id != record_id,
                )
            )

            if existing_group_with_order.scalar_one_or_none() is not None:
                # Conflict detected, rebalance and assign new order_index
                await self.rebalance_order_indices(session, phrase_group.project_id)
                data.order_index = await self.get_next_order_index(session, phrase_group.project_id)

        return await super().update_by_uuid(session, record_id, data)

    async def list_phrase_groups(self, session: AsyncSession, phrase_project_id: UUID) -> Sequence[PhraseGroup]:
        stmt = select(PhraseGroup).filter_by(project_id=phrase_project_id)
        return await self.list_unique(session, stmt)

    async def get_with_phrases(self, session: AsyncSession, phrase_group_id: UUID) -> PhraseGroup:
        stmt = select(PhraseGroup).filter_by(id=phrase_group_id).options(selectinload(PhraseGroup.phrases))
        return await self.get_unique(session, stmt)


