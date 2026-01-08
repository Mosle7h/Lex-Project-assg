from __future__ import annotations
from typing import Sequence
from uuid import UUID

from sqlalchemy import func, select, delete, update
from sqlalchemy.orm import selectinload, joinedload
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.engine.row import Row

from aralects.models import LanguageFunction, FunctionVersion, Level, LearningConcept, ConceptFunctionAssociation
from aralects.models.language_function.schema import (
    LanguageFunctionCreate,
    LanguageFunctionLevelUpdate,
    EnrichedLanguageFunctionRead,
    LanguageFunctionCreateWithOrderIndex,
    LanguageFunctionUpdateWithOrderIndex,
    ConceptFunctionAssociationUpdateOrderIndex,
    ConceptFunctionAssociationUpdateRepetitions,
)
from aralects.repositories.base import BaseRepository


class LanguageFunctionRepository(BaseRepository[LanguageFunction, LanguageFunctionCreate, LanguageFunctionLevelUpdate]):
    @property
    def model(self) -> type[LanguageFunction]:
        return LanguageFunction

    async def get_next_order_index(self, session: AsyncSession, level_id: UUID) -> float:
        result = await session.execute(
            select(func.max(LanguageFunction.order_index)).where(LanguageFunction.level_id == level_id)
        )
        max_index = result.scalar() or 0
        return max_index + 10.0

    async def create_language_function(self, session: AsyncSession, data: LanguageFunctionCreate) -> LanguageFunction:
        order_index = await self.get_next_order_index(session, data.level_id)
        model_data = data.model_dump()
        model_data["order_index"] = order_index
        return await self.create(session, LanguageFunctionCreateWithOrderIndex(**model_data))

    async def rebalance_order_indices(self, session: AsyncSession, level_id: UUID) -> None:
        result = await session.execute(
            select(LanguageFunction)
            .where(LanguageFunction.level_id == level_id)
            .order_by(LanguageFunction.order_index.asc())
        )
        functions = result.scalars().all()
        SPACING = 10.0

        # First pass: Set all order_indices to temporary negative values to avoid conflicts
        for i, function in enumerate(functions):
            function.order_index = -(i + 1)
        await session.flush()

        # Second pass: Set the final order_indices
        for i, function in enumerate(functions):
            new_index = (i + 1) * SPACING
            function.order_index = new_index
        await session.flush()

    async def update_language_function_order_index(
        self, session: AsyncSession, language_function_id: UUID, data: LanguageFunctionUpdateWithOrderIndex
    ) -> LanguageFunction:
        """
        Update a LanguageFunction order index. Handles order_index conflicts proactively.
        """
        values = data.model_dump(exclude_unset=True)

        # If we're updating order_index, check for conflicts proactively
        if "order_index" in values:
            function = await self.get_by_uuid(session, language_function_id)

            # Check if the new order_index conflicts with existing functions
            existing_function_with_order = await session.execute(
                select(LanguageFunction).where(
                    LanguageFunction.level_id == function.level_id,
                    LanguageFunction.order_index == values["order_index"],
                    LanguageFunction.id != language_function_id,
                )
            )

            if existing_function_with_order.scalar_one_or_none() is not None:
                # Conflict detected, rebalance and assign new order_index
                await self.rebalance_order_indices(session, function.level_id)
                values["order_index"] = await self.get_next_order_index(session, function.level_id)

        stmt = update(LanguageFunction).filter_by(id=language_function_id).values(**values).returning(LanguageFunction)
        return await self.update_one(session, stmt)

    async def list_by_project(
        self, session: AsyncSession, function_project_id: UUID, offset: int = 0, limit: int = 100
    ) -> Sequence[LanguageFunction]:
        stmt = (
            select(LanguageFunction)
            .join(Level, LanguageFunction.level_id == Level.id)
            .where(Level.project_id == function_project_id)
            .offset(offset)
            .limit(limit)
        )
        return await self.list(session, stmt)

    async def list_by_level(
        self, session: AsyncSession, level_id: UUID, offset: int = 0, limit: int = 100
    ) -> Sequence[LanguageFunction]:
        stmt = select(LanguageFunction).where(LanguageFunction.level_id == level_id).offset(offset).limit(limit)
        return await self.list(session, stmt)

    async def list_by_level_with_name(
        self, session: AsyncSession, level_id: UUID, offset: int = 0, limit: int = 100
    ) -> Sequence[EnrichedLanguageFunctionRead]:
        """Lists language functions for a level, enriching them with the 'name' from their latest version."""
        latest_version_sq = select(
            FunctionVersion.language_function_id,
            FunctionVersion.name,
            func.row_number()
            .over(partition_by=FunctionVersion.language_function_id, order_by=FunctionVersion.version_id.desc())
            .label("rn"),
        ).subquery("latest_version_sq")

        stmt = (
            select(LanguageFunction, latest_version_sq.c.name.label("name"))
            .join(latest_version_sq, LanguageFunction.id == latest_version_sq.c.language_function_id)
            .where(latest_version_sq.c.rn == 1, LanguageFunction.level_id == level_id)
            .offset(offset)
            .limit(limit)
        )

        results = await session.execute(stmt)

        enriched_functions: list[EnrichedLanguageFunctionRead] = []
        for row in results.mappings():
            function_data = row["LanguageFunction"].__dict__
            function_data["name"] = row["name"]
            enriched_functions.append(EnrichedLanguageFunctionRead.model_validate(function_data))

        return enriched_functions

    async def get_with_versions(self, session: AsyncSession, language_function_id: UUID) -> LanguageFunction:
        """Gets a LanguageFunction and loads its versions."""
        query = (
            select(LanguageFunction).filter_by(id=language_function_id).options(joinedload(LanguageFunction.versions))
        )
        return await self.get_unique(session, query)

    async def get_with_learning_concepts(
        self, session: AsyncSession, language_function_id: UUID
    ) -> Sequence[Row[tuple[LearningConcept, float, int]]]:
        """Gets a LanguageFunction and loads its related learning concepts with their association order_index and repetitions."""
        query = (
            select(
                LearningConcept,
                ConceptFunctionAssociation.order_index,
                ConceptFunctionAssociation.repetitions,
            )
            .join(
                ConceptFunctionAssociation,
                LearningConcept.id == ConceptFunctionAssociation.learning_concept_id,
            )
            .where(ConceptFunctionAssociation.language_function_id == language_function_id)
            .options(
                joinedload(LearningConcept.latest_version),
                joinedload(LearningConcept.group),
                joinedload(LearningConcept.flag),
            )
        )
        result = await session.execute(query)
        return result.all()

    async def delete_function_associations(self, session: AsyncSession, language_function_ids: Sequence[UUID]) -> None:
        stmt = delete(ConceptFunctionAssociation).where(
            ConceptFunctionAssociation.language_function_id.in_(language_function_ids)
        )
        await session.execute(stmt)

    async def get_association_next_order_index(self, session: AsyncSession, language_function_id: UUID) -> float:
        result = await session.execute(
            select(func.max(ConceptFunctionAssociation.order_index)).where(
                ConceptFunctionAssociation.language_function_id == language_function_id
            )
        )
        max_index = result.scalar() or 0
        return max_index + 1.0

    async def add_concept_association(
        self, session: AsyncSession, language_function_id: UUID, concept_id: UUID
    ) -> None:
        """Add a concept association to a language function if it doesn't already exist."""
        # Check if association already exists
        existing_stmt = select(ConceptFunctionAssociation).where(
            ConceptFunctionAssociation.language_function_id == language_function_id,
            ConceptFunctionAssociation.learning_concept_id == concept_id,
        )
        existing = await session.execute(existing_stmt)

        order_index = await self.get_association_next_order_index(session, language_function_id)

        if not existing.scalar_one_or_none():
            # Create new association
            association = ConceptFunctionAssociation(
                language_function_id=language_function_id, learning_concept_id=concept_id, order_index=order_index
            )
            session.add(association)

            await session.flush()

    async def rebalance_association_order_indices(self, session: AsyncSession, language_function_id: UUID) -> None:
        result = await session.execute(
            select(ConceptFunctionAssociation)
            .where(ConceptFunctionAssociation.language_function_id == language_function_id)
            .order_by(ConceptFunctionAssociation.order_index.asc())
        )
        associations = result.scalars().all()
        SPACING = 10.0

        # First pass: Set all order_indices to temporary negative values to avoid conflicts
        for i, association in enumerate(associations):
            association.order_index = -(i + 1)
        await session.flush()

        # Second pass: Set the final order_indices
        for i, association in enumerate(associations):
            new_index = (i + 1) * SPACING
            association.order_index = new_index
        await session.flush()

    async def update_association_order_index(
        self,
        session: AsyncSession,
        language_function_id: UUID,
        concept_id: UUID,
        data: ConceptFunctionAssociationUpdateOrderIndex,
    ) -> ConceptFunctionAssociation:
        """
        Update a ConceptFunctionAssociation order index. Handles order_index conflicts proactively.
        """
        values = data.model_dump(exclude_unset=True)

        # If we're updating order_index, check for conflicts proactively
        if "order_index" in values:
            # Check if the new order_index conflicts with existing associations
            existing_association_with_order = await session.execute(
                select(ConceptFunctionAssociation).where(
                    ConceptFunctionAssociation.language_function_id == language_function_id,
                    ConceptFunctionAssociation.order_index == values["order_index"],
                    ConceptFunctionAssociation.learning_concept_id != concept_id,
                )
            )

            if existing_association_with_order.scalar_one_or_none() is not None:
                # Conflict detected, rebalance and assign new order_index
                await self.rebalance_association_order_indices(session, language_function_id)
                values["order_index"] = await self.get_association_next_order_index(session, language_function_id)

        stmt = (
            update(ConceptFunctionAssociation)
            .filter_by(language_function_id=language_function_id, learning_concept_id=concept_id)
            .values(**values)
            .returning(ConceptFunctionAssociation)
        )
        return await self.update_one(session, stmt)

    async def update_association_repetitions(
        self,
        session: AsyncSession,
        language_function_id: UUID,
        concept_id: UUID,
        data: ConceptFunctionAssociationUpdateRepetitions,
    ) -> ConceptFunctionAssociation:
        """
        Update a ConceptFunctionAssociation repetitions.
        """
        values = data.model_dump(exclude_unset=True)
        stmt = (
            update(ConceptFunctionAssociation)
            .filter_by(language_function_id=language_function_id, learning_concept_id=concept_id)
            .values(**values)
            .returning(ConceptFunctionAssociation)
        )
        return await self.update_one(session, stmt)

    async def remove_concept_association(
        self, session: AsyncSession, language_function_id: UUID, concept_id: UUID
    ) -> None:
        """Remove a concept association from a language function."""
        stmt = delete(ConceptFunctionAssociation).where(
            ConceptFunctionAssociation.language_function_id == language_function_id,
            ConceptFunctionAssociation.learning_concept_id == concept_id,
        )
        await session.execute(stmt)

    # # Search concepts by name/description
    # async def search(self, session: AsyncSession, query: str, limit: int = 20) -> Sequence[Concept]:
    #     ilike_pattern = f"%{query}%"
    #     stmt: Select = (
    #         select(Concept)
    #         .where(or_(Concept.name.ilike(ilike_pattern), Concept.description.ilike(ilike_pattern)))
    #         .order_by(Concept.created_at.desc())
    #         .limit(limit)
    #     )
    #     return await self.list(session, stmt)

    # async def get_with_specific_version(
    #     self, session: AsyncSession, learning_concept_id: UUID, version_id: int
    # ) -> LearningConcept:
    #     """
    #     Gets a LearningConcept and joins a specific version.
    #     """
    #     stmt = (
    #         select(LearningConcept)
    #         .options(selectinload(LearningConcept.versions.and_(ConceptVersion.version_id == version_id)))
    #         .where(LearningConcept.id == learning_concept_id)
    #     )
    #     concept = await self.first(session, stmt)
    #     if not concept.versions:
    #         raise NotFoundError(f"Version {version_id} not found for this LearningConcept")

    #     return concept
