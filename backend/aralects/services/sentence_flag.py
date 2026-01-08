from typing import Sequence
from uuid import UUID

from fastapi import Depends

from aralects.models.sentences.schema import SentenceFlagRead, SentenceFlagCreate, SentenceFlagNameUpdate
from aralects.repositories.base import AsyncSession
from aralects.repositories.sentence_flag import SentenceFlagRepository

class SentenceFlagService:
    flag_repo: SentenceFlagRepository

    def __init__(self, flag_repo: SentenceFlagRepository = Depends(SentenceFlagRepository)) -> None:
        self.flag_repo = flag_repo

    async def list_sentence_flags(self, session: AsyncSession, sentence_project_id: UUID) -> Sequence[SentenceFlagRead]:
        flags = await self.flag_repo.list_sentence_flags(session, sentence_project_id)
        return [SentenceFlagRead.model_validate(flag) for flag in flags]
    
    async def create_sentence_flag(self, session: AsyncSession, data: SentenceFlagCreate) -> SentenceFlagRead:
        flag = await self.flag_repo.create(session, data)
        return SentenceFlagRead.model_validate(flag)
    
    async def update_sentence_flag(self, session: AsyncSession, flag_id: UUID, data: SentenceFlagNameUpdate) -> SentenceFlagRead:
        flag = await self.flag_repo.update_by_uuid(session, flag_id, data)
        return SentenceFlagRead.model_validate(flag)
    
    async def delete_sentence_flag(self, session: AsyncSession, flag_id: UUID) -> None:
        await self.flag_repo.delete_by_uuid(session, flag_id)
