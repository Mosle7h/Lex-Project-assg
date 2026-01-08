from typing import Sequence
from uuid import UUID

from fastapi import Depends


from aralects.models.language_function.schema import EnrichedLanguageFunctionRead, LevelCreate, LevelRead, LevelUpdate
from aralects.repositories.base import AsyncSession
from aralects.repositories.level import LevelRepository


class LevelService:
    level_repo: LevelRepository

    def __init__(self, level_repo: LevelRepository = Depends(LevelRepository)) -> None:
        self.level_repo = level_repo

    async def list_levels(self, session: AsyncSession, function_project_id: UUID) -> Sequence[LevelRead]:
        levels = await self.level_repo.list_levels(session, function_project_id)
        return [LevelRead.model_validate(level) for level in levels]

    async def create_level(self, session: AsyncSession, data: LevelCreate) -> LevelRead:
        level = await self.level_repo.create_level(session, data)
        return LevelRead.model_validate(level)

    async def update_level(self, session: AsyncSession, level_id: UUID, data: LevelUpdate) -> LevelRead:
        level = await self.level_repo.update_by_uuid(session, level_id, data)
        return LevelRead.model_validate(level)

    async def delete_level(self, session: AsyncSession, level_id: UUID) -> None:
        await self.level_repo.delete_by_uuid(session, level_id)

    async def list_functions(self, session: AsyncSession, level_id: UUID) -> Sequence[EnrichedLanguageFunctionRead]:
        level = await self.level_repo.get_with_functions(session, level_id)
        return [EnrichedLanguageFunctionRead.from_language_function(function) for function in level.language_functions]
