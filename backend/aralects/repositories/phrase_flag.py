from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from aralects.models import PhraseFlag
from aralects.models.language_phrase.schema import PhraseFlagCreate, PhraseFlagUpdate
from aralects.repositories.base import BaseRepository


class PhraseFlagRepository(BaseRepository[PhraseFlag, PhraseFlagCreate, PhraseFlagUpdate]):
    @property
    def model(self) -> type[PhraseFlag]:
        return PhraseFlag

    async def list_phrase_flags(self, session: AsyncSession, phrase_project_id: UUID) -> Sequence[PhraseFlag]:
        stmt = select(PhraseFlag).filter_by(project_id=phrase_project_id)
        return await self.list(session, stmt)


