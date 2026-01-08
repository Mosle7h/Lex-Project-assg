from typing import Sequence
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from aralects.models import ConceptGroup
from aralects.models.learning_concept.schema import (
    ConceptGroupCreate,
    ConceptGroupCreateWithOrderIndex,
    ConceptGroupUpdate,
)
from aralects.repositories.base import BaseRepository


class ConceptGroupRepository(BaseRepository[ConceptGroup, ConceptGroupCreate, ConceptGroupUpdate]):
    @property
    def model(self) -> type[ConceptGroup]:
        return ConceptGroup

    async def get_next_order_index(self, session: AsyncSession, project_id: UUID) -> float:
        result = await session.execute(
            select(func.max(ConceptGroup.order_index)).where(ConceptGroup.project_id == project_id)
        )
        max_index = result.scalar() or 0
        return max_index + 10.0

    async def create_concept_group(self, session: AsyncSession, data: ConceptGroupCreate) -> ConceptGroup:
        order_index = await self.get_next_order_index(session, data.project_id)
        model_data = data.model_dump()
        model_data["order_index"] = order_index
        return await self.create(session, ConceptGroupCreateWithOrderIndex(**model_data))

    async def rebalance_order_indices(self, session: AsyncSession, project_id: UUID) -> None:
        result = await session.execute(
            select(ConceptGroup).where(ConceptGroup.project_id == project_id).order_by(ConceptGroup.order_index.asc())
        )
        concept_groups = result.scalars().all()
        SPACING = 10.0

        # First pass: Set all order_indices to temporary negative values to avoid conflicts
        for i, concept_group in enumerate(concept_groups):
            concept_group.order_index = -(i + 1)
        await session.flush()

        # Second pass: Set the final order_indices
        for i, concept_group in enumerate(concept_groups):
            new_index = (i + 1) * SPACING
            concept_group.order_index = new_index
        await session.flush()

    async def update_by_uuid(self, session: AsyncSession, record_id: UUID, data: ConceptGroupUpdate) -> ConceptGroup:
        """
        Update a ConceptGroup by id. Handles order_index and regular fields.
        Proactively handles order_index conflicts by checking and rebalancing before update.
        """
        values = data.model_dump(exclude_unset=True)

        # If we're updating order_index, check for conflicts proactively
        if "order_index" in values:
            concept_group = await self.get_by_uuid(session, record_id)

            # Check if the new order_index conflicts with existing groups
            existing_group_with_order = await session.execute(
                select(ConceptGroup).where(
                    ConceptGroup.project_id == concept_group.project_id,
                    ConceptGroup.order_index == values["order_index"],
                    ConceptGroup.id != record_id,
                )
            )

            if existing_group_with_order.scalar_one_or_none() is not None:
                # Conflict detected, rebalance and assign new order_index
                await self.rebalance_order_indices(session, concept_group.project_id)
                data.order_index = await self.get_next_order_index(session, concept_group.project_id)

        return await super().update_by_uuid(session, record_id, data)

    async def list_concept_groups(self, session: AsyncSession, concept_project_id: UUID) -> Sequence[ConceptGroup]:
        stmt = select(ConceptGroup).filter_by(project_id=concept_project_id)
        return await self.list_unique(session, stmt)

    async def get_with_learning_concepts(self, session: AsyncSession, concept_group_id: UUID) -> ConceptGroup:
        stmt = select(ConceptGroup).filter_by(id=concept_group_id).options(selectinload(ConceptGroup.learning_concepts))
        return await self.get_unique(session, stmt)
