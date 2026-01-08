from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from aralects.models import Sentence, SentenceProject
from aralects.models.sentences.schema import (
    ExportLinkedConcept,
    ExportSentencesResult,
    SentenceProjectCreate,
    SentenceProjectUpdate,
)
from aralects.repositories.base import BaseRepository


class SentenceProjectRepository(BaseRepository[SentenceProject, SentenceProjectCreate, SentenceProjectUpdate]):
    @property
    def model(self) -> type[SentenceProject]:
        return SentenceProject

    async def list_projects(self, session: AsyncSession) -> Sequence[SentenceProject]:
        stmt = select(SentenceProject)
        return await self.list_unique(session, stmt)

    async def list_projects_by_organization(
        self, session: AsyncSession, organization_id: UUID
    ) -> Sequence[SentenceProject]:
        """List projects filtered by organization."""
        stmt = select(SentenceProject).where(SentenceProject.organization_id == organization_id)
        return await self.list_unique(session, stmt)

    async def export_project_sentences(self, session: AsyncSession, project_id: UUID) -> list[ExportSentencesResult]:
        """Export all sentences in a project"""
        stmt = (
            select(Sentence)
            .where(Sentence.project_id == project_id)
            .options(
                joinedload(Sentence.flag),
                selectinload(Sentence.concept_associations),
            )
            .order_by(Sentence.id)
        )

        result = await session.execute(stmt)
        sentences = result.scalars().all()

        export_rows: list[ExportSentencesResult] = []
        for s in sentences:
            linked_concepts = [
                ExportLinkedConcept(concept_id=str(assoc.concept_id), frequency=assoc.frequency)
                for assoc in s.concept_associations
            ]

            export_rows.append(
                ExportSentencesResult(
                    external_id=s.external_id,
                    title=s.title,
                    tokens=[],
                    sentence_words=s.words,
                    linked_concepts=linked_concepts,
                    english_sentence_variants=s.english_variations,
                    arabic_sentence_variants=s.arabic_variations,
                    flag=s.flag.name if s.flag else None,
                    dialogs=s.dialogs,
                    linked_topics=s.linked_topics or [],
                )
            )

        return export_rows
