from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import SentenceFlag
from aralects.models.sentences.schema import SentenceFlagCreate, SentenceFlagUpdate
from aralects.repositories.base import BaseRepository

class SentenceFlagRepository(BaseRepository[SentenceFlag, SentenceFlagCreate, SentenceFlagUpdate]):
    @property
    def model(self) -> type[SentenceFlag]:
        return SentenceFlag

    async def list_sentence_flags(self, session: AsyncSession, sentence_project_id: UUID) -> Sequence[SentenceFlag]:
        stmt = select(SentenceFlag).filter_by(project_id=sentence_project_id)
        return await self.list(session, stmt)
