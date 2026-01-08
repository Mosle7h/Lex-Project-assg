from __future__ import annotations

import json
import re
from typing import Sequence
from uuid import UUID

import pandas as pd
from fastapi import Depends, UploadFile

from aralects.errors import UserFacingError
from aralects.models.learning_concept.schema import (
    ConceptGroupCreateWithOrderIndex,
    ConceptVersionCreate,
    ConceptVersionRead,
    EnrichedLearningConceptRead,
    GenerateLessonResponse,
    ImportConceptsResult,
    LearningConceptContentUpdate,
    LearningConceptCreate,
    LearningConceptFlagUpdate,
    LearningConceptGroupUpdate,
    LearningConceptLinkedWordsUpdate,
    LearningConceptRead,
    LearningConceptUpdateWithOrderIndex,
    LearningConceptWithContentCreate,
    LearningConceptWithContentCreateWithUuids,
    LearningConceptWithContentRead,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.concept_version import ConceptVersionRepository
from aralects.repositories.learning_concept import LearningConceptRepository
from aralects.services.ai_service import AIService
from aralects.services.concept_group import ConceptGroupService


class LearningConceptService:
    concept_repo: LearningConceptRepository
    version_repo: ConceptVersionRepository
    ai_service: AIService
    concept_group_service: ConceptGroupService

    def __init__(
        self,
        concept_repo: LearningConceptRepository = Depends(LearningConceptRepository),
        version_repo: ConceptVersionRepository = Depends(ConceptVersionRepository),
        ai_service: AIService = Depends(AIService),
        concept_group_service: ConceptGroupService = Depends(ConceptGroupService),
    ) -> None:
        self.concept_repo = concept_repo
        self.version_repo = version_repo
        self.ai_service = ai_service
        self.concept_group_service = concept_group_service

    async def get_versions(self, session: AsyncSession, concept_id: UUID) -> Sequence[ConceptVersionRead]:
        versions = await self.version_repo.get_all_versions(session, concept_id)
        return [ConceptVersionRead.model_validate(v) for v in versions]

    async def get_concept_unoptimized(self, session: AsyncSession, concept_id: UUID) -> LearningConceptWithContentRead:
        concept = await self.concept_repo.get_by_uuid(session, concept_id)
        version = await self.version_repo.get_latest_version(session, concept_id)
        return LearningConceptWithContentRead.from_concept_and_version(concept, version)

    async def get_concept(self, session: AsyncSession, concept_id: UUID) -> LearningConceptWithContentRead:
        concept = await self.concept_repo.get_by_uuid(session, concept_id)
        return LearningConceptWithContentRead.from_concept(concept)

    async def create_concept(
        self: "LearningConceptService",
        session: AsyncSession,
        data: LearningConceptWithContentCreate,
        with_uuids: bool = False,
    ) -> LearningConceptWithContentRead:
        concept_data = LearningConceptCreate(
            project_id=data.project_id, group_id=data.group_id, linked_words=data.linked_words
        )
        if with_uuids and hasattr(data, "id"):
            concept_data.id = getattr(data, "id")

        concept = await self.concept_repo.create_learning_concept(session, concept_data)
        version_data = ConceptVersionCreate(
            learning_concept_id=concept.id,
            name=data.name,
            subtitle=data.subtitle,
            short_description=data.short_description,
            prompt_context=data.prompt_context,
            lesson=data.lesson,
            version_id=0,
        )
        version = await self.version_repo.create(session, version_data)
        await session.refresh(concept)  # prefetches the group
        return LearningConceptWithContentRead.from_concept_and_version(concept, version)

    async def import_concepts_json(
        self: "LearningConceptService",
        session: AsyncSession,
        project_id: UUID,
        file: UploadFile,
        accept_uuids: bool = False,
    ) -> ImportConceptsResult:
        """
        Import concepts from a JSON file.
        """
        json_df = await self._read_json_file(session, project_id, file, is_create=True)
        imported_concept_ids: list[UUID] = []

        # Track created groups to avoid duplicates
        created_groups_by_name: dict[str, UUID] = {}
        next_order: float = 10.0

        for _, row in json_df.iterrows():
            # Create group if group_name present
            group_name = str(row.get("group_name", "") or "").strip()
            group_id = None
            if group_name:
                if group_name in created_groups_by_name:
                    group_id = created_groups_by_name[group_name]
                else:
                    # Use provided group_order if any
                    try:
                        order_index = float(row.get("group_order", next_order))
                    except Exception:
                        order_index = next_order
                    group = await self.concept_group_service.group_repo.create(
                        session,
                        ConceptGroupCreateWithOrderIndex(
                            project_id=project_id, name=group_name, order_index=order_index
                        ),
                    )
                    group_id = group.id
                    created_groups_by_name[group_name] = group_id
                    next_order = order_index + 10.0

            concepts = row.get("concepts", [])
            if not isinstance(concepts, list):
                continue
            for concept in concepts:
                if not isinstance(concept, dict):
                    continue
                concept_name = str(concept.get("concept_name", "")).strip()
                description = concept.get("description") or ""
                prompt = concept.get("prompt") or ""
                lesson = concept.get("lesson") or ""
                cleaned_lesson = self._clean_lesson_content(lesson)
                concept_subtitle = str(concept.get("concept_subtitle", "")).strip()
                concept_linked_words = concept.get("linked_words", [])

                concept_data = LearningConceptWithContentCreate(
                    project_id=project_id,
                    group_id=group_id,
                    name=concept_name,
                    subtitle=concept_subtitle,
                    short_description=description,
                    prompt_context=prompt,
                    lesson=cleaned_lesson,
                    linked_words=concept_linked_words,
                )
                if accept_uuids and "concept_id" in concept:
                    concept_data = LearningConceptWithContentCreateWithUuids.model_validate(
                        {**concept_data.model_dump(), "id": concept["concept_id"]}
                    )
                created = await self.create_concept(session, concept_data, with_uuids=accept_uuids)
                imported_concept_ids.append(created.id)

        return ImportConceptsResult(imported_concept_ids=imported_concept_ids)

    async def update_concept_group(
        self, session: AsyncSession, concept_id: UUID, data: LearningConceptGroupUpdate
    ) -> LearningConceptRead:
        # Get the current concept to know its project_id
        current_concept = await self.concept_repo.get_by_uuid(session, concept_id)

        # Get next order index for the new group
        order_index = await self.concept_repo.get_next_order_index(session, current_concept.project_id, data.group_id)

        # Update the concept order index first
        await self.concept_repo.update_learning_concept_order_index(
            session, concept_id, LearningConceptUpdateWithOrderIndex(order_index=order_index)
        )

        # Update the concept group
        concept = await self.concept_repo.update_by_uuid(session, concept_id, data)
        return LearningConceptRead.model_validate(concept)

    async def update_concept_flag(
        self, session: AsyncSession, concept_id: UUID, data: LearningConceptFlagUpdate
    ) -> LearningConceptRead:
        concept = await self.concept_repo.update_by_uuid(session, concept_id, data)
        return LearningConceptRead.model_validate(concept)

    async def update_concept_content(
        self, session: AsyncSession, concept_id: UUID, data: LearningConceptContentUpdate
    ) -> LearningConceptWithContentRead:
        """Doesn't actually update the concept or the version, but creates a new version"""
        previous_version = await self.version_repo.get_latest_version(session, concept_id)
        new_version_id = previous_version.version_id + 1
        version_data = ConceptVersionCreate(
            learning_concept_id=concept_id,
            version_id=new_version_id,
            name=data.name,
            subtitle=data.subtitle,
            short_description=data.short_description,
            prompt_context=data.prompt_context,
            lesson=data.lesson,
        )
        new_version = await self.version_repo.create(session, version_data)
        concept = await self.concept_repo.get_by_uuid(session, concept_id)
        return LearningConceptWithContentRead.from_concept_and_version(concept, new_version)

    async def update_concept_order_index(
        self, session: AsyncSession, concept_id: UUID, data: LearningConceptUpdateWithOrderIndex
    ) -> LearningConceptRead:
        concept = await self.concept_repo.update_learning_concept_order_index(session, concept_id, data)
        return LearningConceptRead.model_validate(concept)

    async def update_concept_linked_words(
        self, session: AsyncSession, concept_id: UUID, data: LearningConceptLinkedWordsUpdate
    ) -> LearningConceptRead:
        concept = await self.concept_repo.update_learning_concept_linked_words(session, concept_id, data)
        return LearningConceptRead.model_validate(concept)

    async def _validate_json_file(
        self, session: AsyncSession, project_id: UUID, df: pd.DataFrame, is_create: bool = False
    ) -> None:
        def is_valid_uuid(x: str) -> bool:
            try:
                UUID(x)
                return True
            except ValueError:
                return False

        def is_valid_uuid_or_none(x: str | None) -> bool:
            if x is None:
                return True
            if isinstance(x, str):
                return is_valid_uuid(x)
            return False

        # Check if the file is empty
        if df.empty:
            raise UserFacingError("JSON file is empty or invalid.")

        # Check if the file has the required columns
        required_columns = ["group_name", "group_id", "group_order", "concepts"]
        df_columns = df.columns.tolist()

        if not required_columns == df_columns:
            raise UserFacingError(
                f"JSON file does not contain the required columns. Expected: {required_columns}, Found: {df.columns.tolist()}. Please check the file and try again."
            )

        # Check if column values are valid
        for column in df.columns:
            if column == "concepts":
                continue
            if column == "group_id":
                if df[column].isna().sum() > 1:
                    raise UserFacingError(
                        f"JSON file contains missing values in the {column} column. Please check the file and try again."
                    )
            else:
                if df[column].isna().any() or df[column].isnull().any():
                    raise UserFacingError(
                        f"JSON file contains missing values in the {column} column. Please check the file and try again."
                    )

        # Check if there is duplicate group_id or group_name or group_order
        if df["group_id"].duplicated().any():
            raise UserFacingError("JSON file contains duplicate group_id. Please check the file and try again.")
        if df["group_name"].duplicated().any():
            raise UserFacingError("JSON file contains duplicate group_name. Please check the file and try again.")
        if df["group_order"].duplicated().any():
            raise UserFacingError("JSON file contains duplicate group_order. Please check the file and try again.")

        # Check if group_name is a valid non-empty string
        if not df["group_name"].apply(lambda x: isinstance(x, str) and x.strip() != "").all():
            raise UserFacingError(
                "JSON file contains invalid group_name (not a non-empty string). Please check the file and try again."
            )

        # Check if group_id is a valid UUID string or None
        if not df["group_id"].apply(is_valid_uuid_or_none).all():
            raise UserFacingError(
                "JSON file contains invalid group_id (not a valid UUID or null). Please check the file and try again."
            )

        # Check if group_order is a valid float
        if not df["group_order"].apply(lambda x: isinstance(x, float) or isinstance(x, int)).all():
            raise UserFacingError(
                "JSON file contains invalid group_order (not a number). Please check the file and try again."
            )

        # Validating concepts
        # Check if concepts is a list of dicts
        if not df["concepts"].apply(lambda x: isinstance(x, list) and all(isinstance(y, dict) for y in x)).all():
            raise UserFacingError(
                "JSON file contains invalid concepts (not an array of objects). Please check the file and try again."
            )

        required_concept_columns = [
            "concept_name",
            "concept_id",
            "concept_order",
            "concept_subtitle",
            "description",
            "prompt",
            "lesson",
            "linked_words",
        ]
        concept_id_list = []
        for concepts in df["concepts"]:
            concept_order_list = []
            for concept in concepts:
                # Check if concept has the required columns
                concept_columns = list(concept.keys())

                if not all(column in concept_columns for column in required_concept_columns):
                    raise UserFacingError(
                        f"Json file does not contain the required columns for concepts. Expected: {required_concept_columns}, Found: {concept_columns}. Please check the file and try again."
                    )

                # Check if concept_name is a valid non-empty string
                if not isinstance(concept["concept_name"], str) or concept["concept_name"].strip() == "":
                    raise UserFacingError(
                        "JSON file contains invalid concept_name, must be a non-empty string. Please check the file and try again."
                    )

                # Check if concept has the concept_subtitle column
                if "concept_subtitle" not in concept:
                    raise UserFacingError("Each concept must include 'concept_subtitle' (can be null).")
                # Check if concept_subtitle is a valid string or None
                if concept["concept_subtitle"] is not None and not isinstance(concept["concept_subtitle"], str):
                    raise UserFacingError("'concept_subtitle' must be a string or null.")

                if is_create:
                    if "linked_words" in concept and not all(isinstance(x, dict) for x in concept["linked_words"]):
                        raise UserFacingError("'linked_words' must be a list of objects.")

                # Check if concept_id is a valid UUID
                if not is_valid_uuid(concept["concept_id"]):
                    raise UserFacingError(
                        "JSON file contains invalid concept_id (not a valid UUID). Please check the file and try again."
                    )

                concept_id_list.append(concept["concept_id"])

                # Check if concept_order is a valid float
                if not isinstance(concept["concept_order"], float) and not isinstance(concept["concept_order"], int):
                    raise UserFacingError(
                        "JSON file contains invalid concept_order (not a number). Please check the file and try again."
                    )

                concept_order_list.append(concept["concept_order"])

                # Check if description is a valid string or None
                if not isinstance(concept["description"], str) and concept["description"] is not None:
                    raise UserFacingError(
                        "JSON file contains invalid description (not a string or null). Please check the file and try again."
                    )

                # Check if prompt is a valid string or None
                if not isinstance(concept["prompt"], str) and concept["prompt"] is not None:
                    raise UserFacingError(
                        "JSON file contains invalid prompt (not a string or null). Please check the file and try again."
                    )

                # Check if lesson is a valid string or None
                if not isinstance(concept["lesson"], str) and concept["lesson"] is not None:
                    raise UserFacingError(
                        "JSON file contains invalid lesson (not a string or null). Please check the file and try again."
                    )

                # Validate linked_words is a list of dicts
                lw = concept["linked_words"]
                if not isinstance(lw, list) or not all(isinstance(x, dict) for x in lw):
                    raise UserFacingError(
                        "JSON file contains invalid linked_words (must be an array of objects). Please check the file and try again."
                    )

            # Check if concept_order is a list of unique floats or ints
            if len(concept_order_list) != len(set(concept_order_list)):
                raise UserFacingError(
                    "JSON file contains duplicate concept_order. Please check the file and try again."
                )

        # Check if concept_id is a list of unique UUIDs
        if len(concept_id_list) != len(set(concept_id_list)):
            raise UserFacingError("JSON file contains duplicate concept_id. Please check the file and try again.")

        if is_create:
            return

        # Check if the current project has the exact same concepts as the json file
        current_concepts = await self.concept_repo.list_by_project(session, project_id)
        current_concept_ids = [str(concept.id) for concept in current_concepts]

        if set(current_concept_ids) != set(concept_id_list):
            raise UserFacingError(
                "JSON file contains concepts that do not exist in the project. Please check the file and try again."
            )

    async def _read_json_file(
        self, session: AsyncSession, project_id: UUID, file: UploadFile, is_create: bool = False
    ) -> pd.DataFrame:
        # Read the file and convert it to a pandas DataFrame
        content = await file.read()
        data = json.loads(content)
        json_df = pd.json_normalize(data)

        # Validate the DataFrame
        await self._validate_json_file(session, project_id, json_df, is_create)

        return json_df

    def _clean_lesson_content(self, lesson_content: str) -> str:
        """Remove unwanted JavaScript code and audio elements from lesson content."""
        # Remove the specific JavaScript code that handles clickable words
        js_pattern = r"<script>\s*.*?clickable-word.*?</script>"

        # Remove audio elements with id='audio-player'
        audio_pattern = r'<audio\s+[^>]*id\s*=\s*[\'"]audio-player[\'"][^>]*>\s*</audio>'

        # Apply both patterns
        cleaned_content = lesson_content
        cleaned_content = re.sub(js_pattern, "", cleaned_content, flags=re.IGNORECASE | re.DOTALL)
        cleaned_content = re.sub(audio_pattern, "", cleaned_content, flags=re.IGNORECASE | re.DOTALL)

        return cleaned_content

    async def bulk_update_concepts(
        self, session: AsyncSession, project_id: UUID, file: UploadFile
    ) -> ImportConceptsResult:
        json_df = await self._read_json_file(session, project_id, file, is_create=False)

        # Get the current concepts and their subtitles
        current_concepts = await self.concept_repo.list_by_project_with_name(session, project_id)
        current_concept_subtitles_by_id = {str(concept.id): concept.subtitle or "" for concept in current_concepts}

        imported_concept_ids: list[UUID] = []
        for _, row in json_df.iterrows():
            concepts = row["concepts"]

            # Update concept if it exists
            for concept in concepts:
                concept_name = concept["concept_name"]
                concept_id = concept["concept_id"]
                description = concept["description"]
                concept_subtitle = concept["concept_subtitle"]
                prompt = concept["prompt"]
                lesson = concept["lesson"]

                # Clean the lesson content to remove unwanted JavaScript
                cleaned_lesson = self._clean_lesson_content(lesson)

                # Update concept if it exists
                await self.update_concept_content(
                    session,
                    concept_id,
                    LearningConceptContentUpdate(
                        name=concept_name,
                        subtitle=concept_subtitle or current_concept_subtitles_by_id[concept_id],
                        short_description=description or "",
                        prompt_context=prompt or "",
                        lesson=cleaned_lesson or "",
                    ),
                )

                # Update linked_words
                linked_words = concept["linked_words"]
                await self.update_concept_linked_words(
                    session,
                    concept_id,
                    LearningConceptLinkedWordsUpdate(linked_words=linked_words),
                )

                imported_concept_ids.append(concept_id)

        return ImportConceptsResult(imported_concept_ids=imported_concept_ids)

    async def delete_concept(self, session: AsyncSession, concept_id: UUID) -> None:
        await self.concept_repo.delete_by_uuid(session, concept_id)

    async def list_by_project_enriched(
        self, session: AsyncSession, project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[EnrichedLearningConceptRead]:
        return await self.concept_repo.list_by_project_with_name(session, project_id, offset, limit)

    async def list_concepts_ids(self, session: AsyncSession, offset: int = 0, limit: int | None = None) -> list[UUID]:
        return await self.concept_repo.list_concepts_ids(session, offset, limit)

    async def generate_lesson(self, session: AsyncSession, concept_id: UUID) -> GenerateLessonResponse:
        """Generate AI lesson content for a concept using its name and description."""
        # Get the current concept's latest version
        latest_version = await self.version_repo.get_latest_version(session, concept_id)
        concept = await self.concept_repo.get_by_uuid(session, concept_id)

        # Generate lesson using AI service
        generated_lesson = await self.ai_service.generate_lesson(
            concept_name=latest_version.name,
            concept_description=latest_version.prompt_context,
            system_prompt=concept.project.system_prompt,
        )
        return GenerateLessonResponse(lesson=generated_lesson, description_snapshot=latest_version.prompt_context)

    # async def bulk_delete(self, session: AsyncSession, concept_ids: Sequence[UUID]) -> None:
    #     await self.concept_repo.bulk_delete(session, concept_ids)
