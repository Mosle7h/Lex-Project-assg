from __future__ import annotations

from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models.lexicon.model import Inflection
from aralects.models.lexicon.schema import InflectionCreate, InflectionUpdate
from aralects.repositories.lexicon_inflection import InflectionRepository


class InflectionService:
    def __init__(self, repo: InflectionRepository):
        self.repo = repo

    async def create(self, session: AsyncSession, data: InflectionCreate) -> Inflection:
        return await self.repo.create(session, data)

    async def get(self, session: AsyncSession, inflection_id: UUID) -> Inflection:
        return await self.repo.get_by_uuid(session, inflection_id)

    async def list_by_lexeme(self, session: AsyncSession, lexeme_id: UUID) -> Sequence[Inflection]:
        q = (
            select(Inflection)
            .where(Inflection.lexeme_id == lexeme_id)
            .order_by(Inflection.created_at.asc())
        )
        return await self.repo.list(session, q)

    async def update(self, session: AsyncSession, inflection_id: UUID, data: InflectionUpdate) -> Inflection:
        return await self.repo.update_by_uuid(session, inflection_id, data)

    async def delete(self, session: AsyncSession, inflection_id: UUID) -> None:
        await self.repo.delete_by_uuid(session, inflection_id)
