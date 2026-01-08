import asyncio
import re
from typing import Sequence
from uuid import UUID

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from aralects.config import config
from aralects.errors import UserFacingError
from aralects.models import (
    ConceptFunctionAssociation,
    ConceptGroup,
    FunctionLevelProject,
    LanguageFunction,
    LearningConcept,
    Level,
)
from aralects.models.language_function.schema import (
    ExportedConcept,
    ExportedConceptGroup,
    ExportedFunction,
    ExportedFunctionConceptAssociation,
    ExportedFunctionProject,
    ExportedLevel,
    FunctionLevelProjectCreate,
    FunctionLevelProjectUpdate,
)
from aralects.repositories.base import BaseRepository


class FunctionProjectRepository(
    BaseRepository[FunctionLevelProject, FunctionLevelProjectCreate, FunctionLevelProjectUpdate]
):
    @property
    def model(self) -> type[FunctionLevelProject]:
        return FunctionLevelProject

    async def list_projects(self, session: AsyncSession) -> Sequence[FunctionLevelProject]:
        stmt = select(FunctionLevelProject)
        return await self.list_unique(session, stmt)

    async def list_projects_by_organization(
        self, session: AsyncSession, organization_id: UUID
    ) -> Sequence[FunctionLevelProject]:
        """List projects filtered by organization."""
        stmt = select(FunctionLevelProject).where(FunctionLevelProject.organization_id == organization_id)
        return await self.list_unique(session, stmt)

    async def get_related_language_functions_ids(self, session: AsyncSession, project_id: UUID) -> Sequence[UUID]:
        stmt = (
            select(LanguageFunction.id)
            .join(Level, Level.id == LanguageFunction.level_id)
            .where(Level.project_id == project_id)
        )
        return await self.list_unique(session, stmt)

    async def list_associated_learning_concept_ids(
        self, session: AsyncSession, project_id: UUID
    ) -> Sequence[UUID]:
        """
        Return unique IDs of LearningConcepts associated with any LanguageFunction
        within the given FunctionLevelProject (by id).
        """
        stmt = (
            select(LearningConcept.id)
            .join(
                ConceptFunctionAssociation,
                LearningConcept.id == ConceptFunctionAssociation.learning_concept_id,
            )
            .join(LanguageFunction, ConceptFunctionAssociation.language_function_id == LanguageFunction.id)
            .join(Level, LanguageFunction.level_id == Level.id)
            .where(Level.project_id == project_id)
            .distinct()
        )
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

    async def export_project(self, session: AsyncSession, project_id: UUID) -> ExportedFunctionProject:
        # Eager load all levels, functions, and concepts
        project = await session.scalar(
            select(FunctionLevelProject)
            .where(FunctionLevelProject.id == project_id)
            .options(
                selectinload(FunctionLevelProject.levels)
                .selectinload(Level.language_functions)
                .options(
                    selectinload(LanguageFunction.versions),
                    selectinload(LanguageFunction.learning_concepts).selectinload(LearningConcept.versions),
                )
            )
        )
        if not project:
            raise UserFacingError("Project not found")

        # Load concept groups that are actually associated with concepts linked to this function project
        exported_concept_groups: list[ExportedConceptGroup] = []
        if project.concept_project_id:
            # Get concept groups that are associated with concepts linked to this function project
            concept_groups = await session.execute(
                select(ConceptGroup)
                .join(LearningConcept, ConceptGroup.id == LearningConcept.group_id)
                .join(ConceptFunctionAssociation, LearningConcept.id == ConceptFunctionAssociation.learning_concept_id)
                .join(LanguageFunction, ConceptFunctionAssociation.language_function_id == LanguageFunction.id)
                .join(Level, LanguageFunction.level_id == Level.id)
                .where(ConceptGroup.project_id == project.concept_project_id, Level.project_id == project_id)
                .distinct()
                .order_by(ConceptGroup.order_index.asc())
            )
            for idx, group in enumerate(concept_groups.scalars(), start=1):
                exported_concept_groups.append(
                    {
                        "group_name": group.name,
                        "group_id": str(group.id),
                        "group_order": idx,
                    }
                )

        # Load all ConceptFunctionAssociation rows for this project in one go
        assoc_rows = await session.execute(
            select(ConceptFunctionAssociation)
            .join(LanguageFunction, ConceptFunctionAssociation.language_function_id == LanguageFunction.id)
            .join(Level, LanguageFunction.level_id == Level.id)
            .where(Level.project_id == project_id)
        )
        # Build a lookup: (function_id, concept_id) -> association
        assoc_map: dict[tuple[str, str], ConceptFunctionAssociation] = {
            (str(row.language_function_id), str(row.learning_concept_id)): row for row in assoc_rows.scalars()
        }

        exported_concepts: dict[str, ExportedConcept] = {}
        exported_levels: list[ExportedLevel] = []
        exported_functions: list[ExportedFunction] = []
        lessons_to_transliterate: list[str] = []
        concept_id_lesson_map: dict[str, str] = {}

        sorted_levels = sorted(project.levels, key=lambda l: l.order_index)
        for level_idx, level in enumerate(sorted_levels, start=1):
            exported_levels.append(
                {
                    "level_name": level.name,
                    "level_id": str(level.id),
                    "description": level.description,
                    "level_order": level_idx,
                }
            )

            sorted_functions = sorted(level.language_functions, key=lambda f: f.order_index)
            for func_idx, func in enumerate(sorted_functions, start=1):
                temp_concept_list: list[tuple[LearningConcept, float]] = []
                for concept in func.learning_concepts:
                    assoc = assoc_map.get((str(func.id), str(concept.id)))
                    concept_order = assoc.order_index if assoc else 0
                    temp_concept_list.append((concept, concept_order))

                sorted_concepts_with_order = sorted(temp_concept_list, key=lambda item: item[1])

                concept_assocs: list[ExportedFunctionConceptAssociation] = []
                for idx, (concept, _) in enumerate(sorted_concepts_with_order, start=1):
                    concept_id_str = str(concept.id)
                    concept_group_id_str = str(concept.group_id) if concept.group_id else None
                    if concept_id_str not in exported_concepts:
                        latest_c_version = concept.latest_version
                        lessons_to_transliterate.append(latest_c_version.lesson)
                        concept_id_lesson_map[concept_id_str] = latest_c_version.lesson
                        # We add "arabic_lesson" and "transliterated_lesson" later
                        exported_concepts[concept_id_str] = {
                            "concept_id": concept_id_str,
                            "group_id": concept_group_id_str,
                            "name": latest_c_version.name,
                            "subtitle": latest_c_version.subtitle,
                            "short_description": latest_c_version.short_description,
                            "prompt_context": latest_c_version.prompt_context,
                            "linked_words": concept.linked_words,
                        }

                    assoc = assoc_map.get((str(func.id), str(concept.id)))
                    concept_assocs.append(
                        {
                            "concept_id": concept_id_str,
                            "order_index": idx,
                            "repetitions": assoc.repetitions if assoc else 4,
                        }
                    )

                latest_f_version = func.latest_version
                exported_functions.append(
                    {
                        "function_id": str(func.id),
                        "function_name": latest_f_version.name,
                        "description": latest_f_version.description,
                        "associated_concepts": concept_assocs,
                        "level_id": str(func.level_id),
                        "function_order": func_idx,
                    }
                )

        # Do batch transliteration for all unique lessons
        if lessons_to_transliterate:
            translit_results = await self.transliterate_html_batch(lessons_to_transliterate)
            # Map back results by order to concept_id
            for concept_id_str, translit in zip(concept_id_lesson_map.keys(), translit_results):
                exported_concepts[concept_id_str]["arabic_lesson"] = translit["arabic"]
                exported_concepts[concept_id_str]["transliterated_lesson"] = translit["transliteration"]

        return {
            "levels": exported_levels,
            "concept_groups": exported_concept_groups,
            "concepts": list(exported_concepts.values()),
            "functions": exported_functions,
        }
