from __future__ import annotations

import logging
from typing import Sequence
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import ConceptVersion, LearningConcept
from aralects.models.learning_concept.schema import (
    EnrichedLearningConceptRead,
    LearningConceptCreate,
    LearningConceptCreateWithOrderIndex,
    LearningConceptFlagUpdate,
    LearningConceptGroupUpdate,
    LearningConceptLinkedWordsUpdate,
    LearningConceptUpdateWithOrderIndex,
)
from aralects.repositories.base import BaseRepository

logger = logging.getLogger(__name__)


class LearningConceptRepository(
    BaseRepository[LearningConcept, LearningConceptCreate, LearningConceptGroupUpdate | LearningConceptFlagUpdate]
):
    @property
    def model(self) -> type[LearningConcept]:
        return LearningConcept

    async def get_next_order_index(
        self, session: AsyncSession, project_id: UUID, group_id: UUID | None = None
    ) -> float:
        query = select(func.max(LearningConcept.order_index))
        if group_id:
            query = query.where(LearningConcept.group_id == group_id)
        else:
            query = query.where(LearningConcept.project_id == project_id, LearningConcept.group_id.is_(None))

        result = await session.execute(query)
        max_index = result.scalar() or 0
        return max_index + 10.0

    async def create_learning_concept(self, session: AsyncSession, data: LearningConceptCreate) -> LearningConcept:
        order_index = await self.get_next_order_index(session, data.project_id, data.group_id)
        model_data = data.model_dump()
        model_data["order_index"] = order_index
        return await self.create(session, LearningConceptCreateWithOrderIndex(**model_data))

    async def rebalance_order_indices(
        self, session: AsyncSession, project_id: UUID, group_id: UUID | None = None
    ) -> None:
        query = select(LearningConcept)
        if group_id:
            query = query.where(LearningConcept.group_id == group_id)
        else:
            query = query.where(LearningConcept.project_id == project_id, LearningConcept.group_id.is_(None))

        result = await session.execute(query.order_by(LearningConcept.order_index.asc()))
        concepts = result.scalars().all()
        SPACING = 10.0

        # First pass: Set all order_indices to temporary negative values to avoid conflicts
        for i, concept in enumerate(concepts):
            concept.order_index = -(i + 1)
        await session.flush()

        # Second pass: Set the final order_indices
        for i, concept in enumerate(concepts):
            new_index = (i + 1) * SPACING
            concept.order_index = new_index
        await session.flush()

    async def update_learning_concept_order_index(
        self, session: AsyncSession, learning_concept_id: UUID, data: LearningConceptUpdateWithOrderIndex
    ) -> LearningConcept:
        """
        Update a LearningConcept order index. Handles order_index conflicts proactively.
        """
        values = data.model_dump(exclude_unset=True)

        # If we're updating order_index, check for conflicts proactively
        if "order_index" in values:
            concept = await self.get_by_uuid(session, learning_concept_id)

            # Check if the new order_index conflicts with existing concepts
            query = select(LearningConcept).where(
                LearningConcept.order_index == values["order_index"], LearningConcept.id != learning_concept_id
            )

            if concept.group_id:
                query = query.where(LearningConcept.group_id == concept.group_id)
            else:
                query = query.where(
                    LearningConcept.project_id == concept.project_id, LearningConcept.group_id.is_(None)
                )

            existing_concept_with_order = await session.execute(query)

            if existing_concept_with_order.scalar_one_or_none() is not None:
                # Conflict detected, rebalance and assign new order_index
                await self.rebalance_order_indices(session, concept.project_id, concept.group_id)
                values["order_index"] = await self.get_next_order_index(session, concept.project_id, concept.group_id)

        stmt = update(LearningConcept).filter_by(id=learning_concept_id).values(**values).returning(LearningConcept)
        return await self.update_one(session, stmt)

    async def update_learning_concept_linked_words(
        self, session: AsyncSession, learning_concept_id: UUID, data: LearningConceptLinkedWordsUpdate
    ) -> LearningConcept:
        stmt = (
            update(LearningConcept)
            .where(LearningConcept.id == learning_concept_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(LearningConcept)
        )
        return await self.update_one(session, stmt)

    async def list_by_project(
        self, session: AsyncSession, project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[LearningConcept]:
        stmt = select(LearningConcept).where(LearningConcept.project_id == project_id).offset(offset).limit(limit)
        return await self.list(session, stmt)

    async def list_by_project_with_name(
        self, session: AsyncSession, project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[EnrichedLearningConceptRead]:
        """
        Lists learning concepts for a project, enriching them with the
        'name', and 'subtitle' from their latest version.
        """
        latest_version_sq = select(
            ConceptVersion.learning_concept_id,
            ConceptVersion.name,
            ConceptVersion.subtitle,
            ConceptVersion.short_description,
            ConceptVersion.prompt_context,
            ConceptVersion.lesson,
            func.row_number()
            .over(partition_by=ConceptVersion.learning_concept_id, order_by=ConceptVersion.version_id.desc())
            .label("rn"),
        ).subquery("latest_version_sq")

        stmt = (
            select(
                LearningConcept,
                latest_version_sq.c.name.label("name"),
                latest_version_sq.c.subtitle.label("subtitle"),
                latest_version_sq.c.short_description.label("short_description"),
                latest_version_sq.c.prompt_context.label("prompt_context"),
                latest_version_sq.c.lesson.label("lesson"),
            )
            .join(latest_version_sq, LearningConcept.id == latest_version_sq.c.learning_concept_id)
            .where(latest_version_sq.c.rn == 1, LearningConcept.project_id == project_id)
            .offset(offset)
        )
        if limit:
            stmt = stmt.limit(limit)

        results = await session.execute(stmt)

        enriched_concepts: list[EnrichedLearningConceptRead] = []
        for row in results.mappings():
            concept_data = row["LearningConcept"].__dict__
            concept_data["name"] = row["name"]
            concept_data["subtitle"] = row["subtitle"]
            concept_data["short_description"] = row["short_description"]
            concept_data["prompt_context"] = row["prompt_context"]
            concept_data["lesson"] = row["lesson"]
            enriched_concepts.append(EnrichedLearningConceptRead.model_validate(concept_data))

        return enriched_concepts

    async def list_concepts_ids(self, session: AsyncSession, offset: int = 0, limit: int | None = None) -> list[UUID]:
        stmt = select(LearningConcept.id).order_by(LearningConcept.id).offset(offset)
        if limit is not None:
            stmt = stmt.limit(limit)
        return await self.list_unique(session, stmt)
