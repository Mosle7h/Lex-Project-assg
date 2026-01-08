from typing import Sequence
from uuid import UUID

from fastapi import Depends

from aralects.models.language_phrase.schema import (
    LanguagePhraseRead,
    PhraseGroupCreate,
    PhraseGroupRead,
    PhraseGroupUpdate,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.phrase_group import PhraseGroupRepository


class PhraseGroupService:
    group_repo: PhraseGroupRepository

    def __init__(self, group_repo: PhraseGroupRepository = Depends(PhraseGroupRepository)) -> None:
        self.group_repo = group_repo

    async def list_phrase_groups(self, session: AsyncSession, phrase_project_id: UUID) -> Sequence[PhraseGroupRead]:
        groups = await self.group_repo.list_phrase_groups(session, phrase_project_id)
        return [PhraseGroupRead.model_validate(group) for group in groups]

    async def create_phrase_group(self, session: AsyncSession, data: PhraseGroupCreate) -> PhraseGroupRead:
        group = await self.group_repo.create_phrase_group(session, data)
        return PhraseGroupRead.model_validate(group)

    async def update_phrase_group(
        self, session: AsyncSession, group_id: UUID, data: PhraseGroupUpdate
    ) -> PhraseGroupRead:
        group = await self.group_repo.update_by_uuid(session, group_id, data)
        return PhraseGroupRead.model_validate(group)

    async def delete_phrase_group(self, session: AsyncSession, group_id: UUID) -> None:
        await self.group_repo.delete_by_uuid(session, group_id)

    async def list_phrases(self, session: AsyncSession, group_id: UUID) -> Sequence[LanguagePhraseRead]:
        group = await self.group_repo.get_with_phrases(session, group_id)
        return [LanguagePhraseRead.model_validate(phrase) for phrase in group.phrases]
