from __future__ import annotations
from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import FunctionVersion
from aralects.models.language_function.schema import (
    FunctionVersionCreate,
    FunctionVersionUpdate,
)
from aralects.repositories.base import BaseRepository


class FunctionVersionRepository(BaseRepository[FunctionVersion, FunctionVersionCreate, FunctionVersionUpdate]):
    @property
    def model(self) -> type[FunctionVersion]:
        return FunctionVersion

    async def get_latest_version(self, session: AsyncSession, language_function_id: UUID) -> FunctionVersion:
        stmt = (
            select(FunctionVersion)
            .where(FunctionVersion.language_function_id == language_function_id)
            .order_by(FunctionVersion.version_id.desc())
            .limit(1)
        )
        return await self.first(session, stmt)

    async def get_all_versions(self, session: AsyncSession, language_function_id: UUID) -> Sequence[FunctionVersion]:
        stmt = select(FunctionVersion).where(FunctionVersion.language_function_id == language_function_id)
        return await self.list(session, stmt)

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
