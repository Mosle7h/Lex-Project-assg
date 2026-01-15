from __future__ import annotations

from typing import Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from aralects.repositories.lexicon_root import RootRepository
from aralects.models.lexicon.schema import RootCreate, RootUpdate
from aralects.models.lexicon.model import Root
from sqlalchemy import select


class RootService:
    def __init__(self, repo: RootRepository):
        self.repo = repo

    async def create(self, session: AsyncSession, data: RootCreate) -> Root:
        return await self.repo.create(session, data)

    async def get(self, session: AsyncSession, root_id: UUID) -> Root:
        return await self.repo.get_by_uuid(session, root_id)

    async def list_by_project(self, session: AsyncSession, project_id: UUID) -> Sequence[Root]:
        q = select(Root).where(Root.project_id == project_id).order_by(Root.created_at.asc())
        return await self.repo.list(session, q)

    async def update(self, session: AsyncSession, root_id: UUID, data: RootUpdate) -> Root:
        return await self.repo.update_by_uuid(session, root_id, data)

    async def delete(self, session: AsyncSession, root_id: UUID) -> None:
        await self.repo.delete_by_uuid(session, root_id)
