import httpx
import re
from typing import Sequence
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from aralects.models import ConceptGroup, LearningConcept

from aralects.models import ConceptProject
from aralects.models.learning_concept.schema import (
    ConceptProjectCreate,
    ConceptProjectUpdate,
    ExportConcept,
    ExportConceptFormatted,
    ExportConceptGroup,
)
from aralects.repositories.base import BaseRepository
from aralects.config import config


class ConceptProjectRepository(BaseRepository[ConceptProject, ConceptProjectCreate, ConceptProjectUpdate]):
    @property
    def model(self) -> type[ConceptProject]:
        return ConceptProject

    async def list_projects(self, session: AsyncSession) -> Sequence[ConceptProject]:
        stmt = select(ConceptProject)
        return await self.list_unique(session, stmt)

    async def list_projects_by_organization(
        self, session: AsyncSession, organization_id: UUID
    ) -> Sequence[ConceptProject]:
        """List projects filtered by organization."""
        stmt = select(ConceptProject).where(ConceptProject.organization_id == organization_id)
        return await self.list_unique(session, stmt)

    async def transliterate_html_batch(self, html_list: list[str]) -> list[dict]:
        base_url = str(config.AI_API_BASE_URL)
        headers = {}
        if config.AI_API_KEY:
            headers["X-API-Key"] = config.AI_API_KEY
        async with httpx.AsyncClient(base_url=base_url, timeout=30.0) as client:
            response = await client.post("/v1/bulk-transliterate-html", json={"texts": html_list}, headers=headers)
            if response.status_code != 200:
                try:
                    error_json = response.json()
                    error_msg = error_json.get("error", response.text)
                except Exception:
                    error_msg = response.text
                raise RuntimeError(f"Bulk transliteration failed: {response.status_code} - {error_msg}")
            try:
                data = response.json()["data"]
                return data
            except Exception as e:
                raise RuntimeError(f"Malformed response from bulk transliteration: {e}")

    def remove_html_tags(self, html_str: str) -> str:
        html_str = re.sub(r"<script.*?>.*?</script>", "", html_str)
        html_str = re.sub(r"<.*?>", "", html_str)
        html_str = html_str.strip()
        return html_str

    async def transliterate_concepts(self, concepts: list[LearningConcept]) -> dict[str, dict[str, str]]:
        # Collect lessons for transliteration
        lessons_to_transliterate = [concept.latest_version.lesson for concept in concepts]
        if not lessons_to_transliterate:
            return {}

        translit_results = await self.transliterate_html_batch(lessons_to_transliterate)
        return {str(concept.id): translit for concept, translit in zip(concepts, translit_results)}

    async def export_project(
        self, session: AsyncSession, project_id: UUID, with_formatting: bool = True
    ) -> list[ExportConceptGroup]:
        # Eager load all groups and concepts (and their latest_version)
        project = await session.scalar(
            select(ConceptProject)
            .where(ConceptProject.id == project_id)
            .options(
                selectinload(ConceptProject.concept_groups)
                .selectinload(ConceptGroup.learning_concepts)
                .selectinload(LearningConcept.latest_version),
                selectinload(ConceptProject.learning_concepts).selectinload(LearningConcept.latest_version),
            )
        )
        if not project:
            return []

        # Sort groups by order_index and reindex
        sorted_groups = sorted(project.concept_groups, key=lambda g: g.order_index)
        group_order_map: dict[UUID, int] = {}
        for idx, group in enumerate(sorted_groups, start=1):
            group_order_map[group.id] = idx

        # Sort all concepts by group_id (ungrouped first), then by order_index
        all_concepts = sorted(
            project.learning_concepts,
            key=lambda c: ((0 if c.group_id is None else 1, group_order_map.get(c.group_id, 0)), c.order_index),
        )

        # Reindex order_index within each group (reset on group change)
        reindexed_concepts: list[tuple[LearningConcept, int]] = []
        last_group_id: UUID | None = None
        concept_order_index = 1
        for concept in all_concepts:
            group_id = concept.group_id
            if group_id != last_group_id:
                concept_order_index = 1
                last_group_id = group_id
            reindexed_concepts.append((concept, concept_order_index))
            concept_order_index += 1

        if with_formatting:
            concept_id_lesson_map = await self.transliterate_concepts(all_concepts)

        def create_formatted_concept_export(concept: LearningConcept, idx: int) -> ExportConceptFormatted:
            concept_id = str(concept.id)
            arabic_lesson: str = concept_id_lesson_map.get(concept_id, {}).get("arabic", "")
            transliterated_lesson: str = concept_id_lesson_map.get(concept_id, {}).get("transliteration", "")
            arabic_lesson_no_html = self.remove_html_tags(arabic_lesson)
            transliterated_lesson_no_html: str = self.remove_html_tags(transliterated_lesson)

            return {
                "concept_name": concept.latest_version.name,
                "concept_subtitle": concept.latest_version.subtitle,
                "concept_id": concept_id,
                "concept_order": idx,
                "description": concept.latest_version.short_description,
                "prompt": concept.latest_version.prompt_context,
                "linked_words": concept.linked_words,
                "arabic_lesson": arabic_lesson,
                "transliterated_lesson": transliterated_lesson,
                "arabic_lesson_no_html": arabic_lesson_no_html,
                "transliterated_lesson_no_html": transliterated_lesson_no_html,
            }

        def create_concept_export(concept: LearningConcept, idx: int) -> ExportConcept:
            return {
                "concept_name": concept.latest_version.name,
                "concept_subtitle": concept.latest_version.subtitle,
                "concept_id": str(concept.id),
                "concept_order": idx,
                "description": concept.latest_version.short_description,
                "prompt": concept.latest_version.prompt_context,
                "linked_words": concept.linked_words,
                "lesson": concept.latest_version.lesson,
            }

        # Prepare export data
        export_data: list[ExportConceptGroup] = []

        # Ungrouped concepts
        ungrouped_concepts = [(c, idx) for c, idx in reindexed_concepts if c.group_id is None]
        if ungrouped_concepts:
            curr_concepts: list[ExportConcept | ExportConceptFormatted] = []
            for c, idx in ungrouped_concepts:
                if with_formatting:
                    curr_concepts.append(create_formatted_concept_export(c, idx))
                else:
                    curr_concepts.append(create_concept_export(c, idx))
            export_data.append(
                {"group_name": "Ungrouped", "group_id": None, "group_order": -1, "concepts": curr_concepts}
            )

        # Grouped concepts
        for group in sorted_groups:
            group_concepts = [(c, idx) for c, idx in reindexed_concepts if c.group_id == group.id]
            curr_concepts = []
            for c, idx in group_concepts:
                if with_formatting:
                    curr_concepts.append(create_formatted_concept_export(c, idx))
                else:
                    curr_concepts.append(create_concept_export(c, idx))

            export_data.append(
                {
                    "group_name": group.name,
                    "group_id": str(group.id),
                    "group_order": group_order_map[group.id],
                    "concepts": curr_concepts,
                }
            )

        return export_data
