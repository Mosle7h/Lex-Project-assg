from __future__ import annotations

from typing import Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from aralects.repositories.lexicon_project import LexiconProjectRepository
from aralects.models.lexicon.schema import LexiconProjectCreate, LexiconProjectUpdate


class LexiconProjectService:
    def __init__(self, repo: LexiconProjectRepository):
        self.repo = repo

    async def create(self, session: AsyncSession, data: LexiconProjectCreate):
        return await self.repo.create(session, data)

    async def get(self, session: AsyncSession, id: UUID):
        return await self.repo.get_by_uuid(session, id)

    async def list(self, session: AsyncSession) -> Sequence:
        return await self.repo.list_all(session)

    async def update(self, session: AsyncSession, id: UUID, data: LexiconProjectUpdate):
        return await self.repo.update_by_uuid(session, id, data)

    async def delete(self, session: AsyncSession, id: UUID) -> None:
        await self.repo.delete_by_uuid(session, id)
