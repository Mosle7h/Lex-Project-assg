from __future__ import annotations

from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models.lexicon.model import Lexeme
from aralects.models.lexicon.schema import LexemeCreate, LexemeUpdate
from aralects.repositories.lexicon_lexeme import LexemeRepository


class LexemeService:
    def __init__(self, repo: LexemeRepository):
        self.repo = repo

    async def create(self, session: AsyncSession, data: LexemeCreate) -> Lexeme:
        return await self.repo.create(session, data)

    async def get(self, session: AsyncSession, lexeme_id: UUID) -> Lexeme:
        return await self.repo.get_by_uuid(session, lexeme_id)

    async def list_by_root(self, session: AsyncSession, root_id: UUID) -> Sequence[Lexeme]:
        q = select(Lexeme).where(Lexeme.root_id == root_id).order_by(Lexeme.created_at.asc())
        return await self.repo.list(session, q)

    async def update(self, session: AsyncSession, lexeme_id: UUID, data: LexemeUpdate) -> Lexeme:
        return await self.repo.update_by_uuid(session, lexeme_id, data)

    async def delete(self, session: AsyncSession, lexeme_id: UUID) -> None:
        await self.repo.delete_by_uuid(session, lexeme_id)
