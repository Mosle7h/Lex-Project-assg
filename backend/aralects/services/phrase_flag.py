from typing import Sequence
from uuid import UUID

from fastapi import Depends

from aralects.models.language_phrase.schema import (
    PhraseFlagCreate,
    PhraseFlagRead,
    PhraseFlagUpdate,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.phrase_flag import PhraseFlagRepository


class PhraseFlagService:
    flag_repo: PhraseFlagRepository

    def __init__(self, flag_repo: PhraseFlagRepository = Depends(PhraseFlagRepository)) -> None:
        self.flag_repo = flag_repo

    async def list_phrase_flags(self, session: AsyncSession, phrase_project_id: UUID) -> Sequence[PhraseFlagRead]:
        flags = await self.flag_repo.list_phrase_flags(session, phrase_project_id)
        return [PhraseFlagRead.model_validate(flag) for flag in flags]

    async def create_phrase_flag(self, session: AsyncSession, data: PhraseFlagCreate) -> PhraseFlagRead:
        flag = await self.flag_repo.create(session, data)
        return PhraseFlagRead.model_validate(flag)

    async def update_phrase_flag(self, session: AsyncSession, flag_id: UUID, data: PhraseFlagUpdate) -> PhraseFlagRead:
        flag = await self.flag_repo.update_by_uuid(session, flag_id, data)
        return PhraseFlagRead.model_validate(flag)

    async def delete_phrase_flag(self, session: AsyncSession, flag_id: UUID) -> None:
        await self.flag_repo.delete_by_uuid(session, flag_id)


