from __future__ import annotations

from typing import Sequence
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import LanguagePhrase
from aralects.models.language_phrase.schema import (
    LanguagePhraseCreate,
    LanguagePhraseCreateWithOrderIndex,
    LanguagePhraseFlagUpdate,
    LanguagePhraseGroupUpdate,
    LanguagePhraseLinkedWordsUpdate,
    LanguagePhraseUpdateWithOrderIndex,
)
from aralects.repositories.base import BaseRepository


class LanguagePhraseRepository(
    BaseRepository[
        LanguagePhrase,
        LanguagePhraseCreate,
        LanguagePhraseGroupUpdate | LanguagePhraseFlagUpdate,
    ]
):
    @property
    def model(self) -> type[LanguagePhrase]:
        return LanguagePhrase

    async def get_next_order_index(
        self, session: AsyncSession, project_id: UUID, group_id: UUID | None = None
    ) -> float:
        query = select(func.max(LanguagePhrase.order_index))
        if group_id:
            query = query.where(LanguagePhrase.group_id == group_id)
        else:
            query = query.where(LanguagePhrase.project_id == project_id, LanguagePhrase.group_id.is_(None))

        result = await session.execute(query)
        max_index = result.scalar() or 0
        return max_index + 10.0

    async def create_language_phrase(self, session: AsyncSession, data: LanguagePhraseCreate) -> LanguagePhrase:
        order_index = await self.get_next_order_index(session, data.project_id, data.group_id)
        model_data = data.model_dump()
        model_data["order_index"] = order_index
        return await self.create(session, LanguagePhraseCreateWithOrderIndex(**model_data))

    async def rebalance_order_indices(
        self, session: AsyncSession, project_id: UUID, group_id: UUID | None = None
    ) -> None:
        query = select(LanguagePhrase)
        if group_id:
            query = query.where(LanguagePhrase.group_id == group_id)
        else:
            query = query.where(LanguagePhrase.project_id == project_id, LanguagePhrase.group_id.is_(None))

        result = await session.execute(query.order_by(LanguagePhrase.order_index.asc()))
        phrases = result.scalars().all()
        SPACING = 10.0

        # First pass: temporary negative values to avoid unique conflicts
        for i, phr in enumerate(phrases):
            phr.order_index = -(i + 1)
        await session.flush()

        # Second pass: assign final spaced indices
        for i, phr in enumerate(phrases):
            new_index = (i + 1) * SPACING
            phr.order_index = new_index
        await session.flush()

    async def update_language_phrase_order_index(
        self, session: AsyncSession, phrase_id: UUID, data: LanguagePhraseUpdateWithOrderIndex
    ) -> LanguagePhrase:
        """Update a LanguagePhrase order index. Handles conflicts proactively."""
        values = data.model_dump(exclude_unset=True)

        if "order_index" in values:
            phrase = await self.get_by_uuid(session, phrase_id)

            # Check for conflict within the same group/ungrouped scope
            query = select(LanguagePhrase).where(
                LanguagePhrase.order_index == values["order_index"], LanguagePhrase.id != phrase_id
            )
            if phrase.group_id:
                query = query.where(LanguagePhrase.group_id == phrase.group_id)
            else:
                query = query.where(LanguagePhrase.project_id == phrase.project_id, LanguagePhrase.group_id.is_(None))

            existing_with_order = await session.execute(query)
            if existing_with_order.scalar_one_or_none() is not None:
                await self.rebalance_order_indices(session, phrase.project_id, phrase.group_id)
                values["order_index"] = await self.get_next_order_index(session, phrase.project_id, phrase.group_id)

        stmt = update(LanguagePhrase).filter_by(id=phrase_id).values(**values).returning(LanguagePhrase)
        return await self.update_one(session, stmt)

    async def update_language_phrase_linked_words(
        self, session: AsyncSession, phrase_id: UUID, data: LanguagePhraseLinkedWordsUpdate
    ) -> LanguagePhrase:
        stmt = (
            update(LanguagePhrase)
            .where(LanguagePhrase.id == phrase_id)
            .values(**data.model_dump(exclude_unset=True))
            .returning(LanguagePhrase)
        )
        return await self.update_one(session, stmt)

    async def list_by_project(
        self, session: AsyncSession, project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[LanguagePhrase]:
        stmt = select(LanguagePhrase).where(LanguagePhrase.project_id == project_id).offset(offset).limit(limit)
        return await self.list(session, stmt)
