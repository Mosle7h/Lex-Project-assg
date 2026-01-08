from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from aralects.models import LanguagePhrase, PhraseGroup, PhraseProject
from aralects.models.language_phrase.schema import PhraseProjectCreate, PhraseProjectUpdate
from aralects.repositories.base import BaseRepository


class PhraseProjectRepository(BaseRepository[PhraseProject, PhraseProjectCreate, PhraseProjectUpdate]):
    @property
    def model(self) -> type[PhraseProject]:
        return PhraseProject

    async def list_projects(self, session: AsyncSession) -> Sequence[PhraseProject]:
        stmt = select(PhraseProject)
        return await self.list_unique(session, stmt)

    async def list_projects_by_organization(
        self, session: AsyncSession, organization_id: UUID
    ) -> Sequence[PhraseProject]:
        """List projects filtered by organization."""
        stmt = select(PhraseProject).where(PhraseProject.organization_id == organization_id)
        return await self.list_unique(session, stmt)

    async def export_project(self, session: AsyncSession, project_id: UUID) -> list[dict]:
        """Export a Phrase Project into a grouped structure with stable ordering.

        Structure:
        [
          {
            "group_name": str,
            "group_id": str | None,
            "group_order": int,  # -1 for ungrouped
            "phrases": [
              {
                "phrase_id": str,
                "phrase_order": int,
                "gloss": str,
                "linked_words": list[dict]
              }, ...
            ]
          }, ...
        ]
        """
        # Eager load all groups and phrases
        project = await session.scalar(
            select(PhraseProject)
            .where(PhraseProject.id == project_id)
            .options(
                selectinload(PhraseProject.phrase_groups).selectinload(PhraseGroup.phrases),
                selectinload(PhraseProject.phrases),
            )
        )
        if not project:
            return []

        # Sort groups by order_index and assign sequential group_order
        sorted_groups = sorted(project.phrase_groups, key=lambda g: g.order_index)
        group_order_map: dict[UUID, int] = {}
        for idx, group in enumerate(sorted_groups, start=1):
            group_order_map[group.id] = idx

        # Collect all phrases (grouped and ungrouped)
        all_phrases = list(project.phrases)

        # Sort phrases: ungrouped first, then by group order, then by order_index
        def phrase_sort_key(p: LanguagePhrase) -> tuple[int, int, float]:
            group_rank = 0 if p.group_id is None else 1
            group_order = -1 if p.group_id is None else group_order_map.get(p.group_id, 0)
            return (group_rank, group_order, p.order_index)

        all_phrases.sort(key=phrase_sort_key)

        # Reindex phrases within each group (including ungrouped as a pseudo-group)
        reindexed: list[tuple[LanguagePhrase, int]] = []
        last_group_id: UUID | None = None
        order_counter = 1
        for phrase in all_phrases:
            gid = phrase.group_id
            if gid != last_group_id:
                order_counter = 1
                last_group_id = gid
            reindexed.append((phrase, order_counter))
            order_counter += 1

        export_data: list[dict] = []

        # Ungrouped
        ungrouped = [(p, idx) for (p, idx) in reindexed if p.group_id is None]
        if ungrouped:
            phrases_payload = [
                {
                    "phrase_id": str(p.id),
                    "phrase_order": idx,
                    "gloss": p.gloss,
                    "linked_words": p.linked_words,
                }
                for p, idx in ungrouped
            ]
            export_data.append(
                {
                    "group_name": "Ungrouped",
                    "group_id": None,
                    "group_order": -1,
                    "phrases": phrases_payload,
                }
            )

        # Grouped
        for group in sorted_groups:
            group_phrases = [(p, idx) for (p, idx) in reindexed if p.group_id == group.id]
            if not group_phrases:
                continue
            phrases_payload = [
                {
                    "phrase_id": str(p.id),
                    "phrase_order": idx,
                    "gloss": p.gloss,
                    "linked_words": p.linked_words,
                }
                for p, idx in group_phrases
            ]
            export_data.append(
                {
                    "group_name": group.name,
                    "group_id": str(group.id),
                    "group_order": group_order_map[group.id],
                    "phrases": phrases_payload,
                }
            )

        return export_data
