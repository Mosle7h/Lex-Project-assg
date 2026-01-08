from __future__ import annotations
import json
from typing import Sequence
from uuid import UUID

from fastapi import Depends, UploadFile

from aralects.errors import UserFacingError
from aralects.repositories.base import AsyncSession
from aralects.repositories.function_version import FunctionVersionRepository
from aralects.repositories.language_function import LanguageFunctionRepository
from aralects.repositories.learning_concept import LearningConceptRepository
from aralects.repositories.level import LevelRepository
from aralects.models.language_function.schema import (
    LanguageFunctionCreate,
    LanguageFunctionLevelUpdate,
    LanguageFunctionRead,
    LanguageFunctionWithContentCreate,
    FunctionVersionCreate,
    LanguageFunctionContentUpdate,
    FunctionVersionRead,
    LanguageFunctionWithContentRead,
    EnrichedLanguageFunctionRead,
    LanguageFunctionUpdateWithOrderIndex,
    ConceptFunctionAssociationUpdateOrderIndex,
    ConceptFunctionAssociationUpdateRepetitions,
    ImportFunctionsResult,
    LevelCreate,
)
from aralects.models.learning_concept.schema import EnrichedLearningConceptRead
from aralects.models.language_function.model import Level, FunctionVersion
from aralects.models.learning_concept.model import LearningConcept


class LanguageFunctionService:
    language_function_repo: LanguageFunctionRepository
    version_repo: FunctionVersionRepository
    learning_concept_repo: LearningConceptRepository
    level_repo: LevelRepository

    def __init__(
        self,
        language_function_repo: LanguageFunctionRepository = Depends(LanguageFunctionRepository),
        version_repo: FunctionVersionRepository = Depends(FunctionVersionRepository),
        learning_concept_repo: LearningConceptRepository = Depends(LearningConceptRepository),
        level_repo: LevelRepository = Depends(LevelRepository),
    ) -> None:
        self.language_function_repo = language_function_repo
        self.version_repo = version_repo
        self.learning_concept_repo = learning_concept_repo
        self.level_repo = level_repo

    async def get_versions(self, session: AsyncSession, language_function_id: UUID) -> Sequence[FunctionVersionRead]:
        versions = await self.version_repo.get_all_versions(session, language_function_id)
        return [FunctionVersionRead.model_validate(v) for v in versions]

    async def create_language_function(
        self, session: AsyncSession, data: LanguageFunctionWithContentCreate
    ) -> LanguageFunctionWithContentRead:
        language_function_data = LanguageFunctionCreate(level_id=data.level_id)
        language_function = await self.language_function_repo.create_language_function(session, language_function_data)
        version_data = FunctionVersionCreate(
            language_function_id=language_function.id,
            name=data.name,
            description=data.description,
            version_id=0,
        )
        version = await self.version_repo.create(session, version_data)
        await session.refresh(language_function)  # prefetches the level
        return LanguageFunctionWithContentRead.from_function_and_version(language_function, version)

    async def get_language_function(
        self, session: AsyncSession, language_function_id: UUID
    ) -> LanguageFunctionWithContentRead:
        language_function = await self.language_function_repo.get_by_uuid(session, language_function_id)
        # version = await self.version_repo.get_latest_version(session, language_function_id)
        return LanguageFunctionWithContentRead.from_language_function(language_function)

    async def get_language_function_old(
        self, session: AsyncSession, language_function_id: UUID
    ) -> LanguageFunctionWithContentRead:
        language_function = await self.language_function_repo.get_with_versions(session, language_function_id)
        return LanguageFunctionWithContentRead.from_language_function_old(language_function)

    async def get_language_function_unoptimized(
        self, session: AsyncSession, language_function_id: UUID
    ) -> LanguageFunctionWithContentRead:
        function = await self.language_function_repo.get_by_uuid(session, language_function_id)
        version = await self.version_repo.get_latest_version(session, language_function_id)
        return LanguageFunctionWithContentRead.from_function_and_version(function, version)

    async def update_language_function_level(
        self, session: AsyncSession, language_function_id: UUID, data: LanguageFunctionLevelUpdate
    ) -> LanguageFunctionRead:
        language_function = await self.language_function_repo.update_by_uuid(session, language_function_id, data)
        return LanguageFunctionRead.model_validate(language_function)

    async def update_language_function_order_index(
        self, session: AsyncSession, language_function_id: UUID, data: LanguageFunctionUpdateWithOrderIndex
    ) -> LanguageFunctionRead:
        language_function = await self.language_function_repo.update_language_function_order_index(
            session, language_function_id, data
        )
        return LanguageFunctionRead.model_validate(language_function)

    async def update_language_function_content(
        self, session: AsyncSession, language_function_id: UUID, data: LanguageFunctionContentUpdate
    ) -> LanguageFunctionWithContentRead:
        """Doesn't actually update the language function or the version, but creates a new version"""
        previous_version = await self.version_repo.get_latest_version(session, language_function_id)
        new_version_id = previous_version.version_id + 1
        version_data = FunctionVersionCreate(
            language_function_id=language_function_id,
            version_id=new_version_id,
            name=data.name,
            description=data.description,
        )
        new_version = await self.version_repo.create(session, version_data)
        language_function = await self.language_function_repo.get_by_uuid(session, language_function_id)
        return LanguageFunctionWithContentRead.from_function_and_version(language_function, new_version)

    async def get_related_concepts(
        self, session: AsyncSession, language_function_id: UUID
    ) -> Sequence[EnrichedLearningConceptRead]:
        concepts_with_order = await self.language_function_repo.get_with_learning_concepts(
            session, language_function_id
        )
        return [
            EnrichedLearningConceptRead.from_concept(c, related_order_index=order_index, repetitions=repetitions)
            for c, order_index, repetitions in concepts_with_order
        ]

    async def add_concept_to_function(
        self, session: AsyncSession, language_function_id: UUID, concept_id: UUID
    ) -> None:
        await self.language_function_repo.add_concept_association(session, language_function_id, concept_id)

    async def update_concept_order_index(
        self,
        session: AsyncSession,
        language_function_id: UUID,
        concept_id: UUID,
        data: ConceptFunctionAssociationUpdateOrderIndex,
    ) -> None:
        await self.language_function_repo.update_association_order_index(
            session, language_function_id, concept_id, data
        )

    async def update_concept_repetitions(
        self,
        session: AsyncSession,
        language_function_id: UUID,
        concept_id: UUID,
        data: ConceptFunctionAssociationUpdateRepetitions,
    ) -> None:
        await self.language_function_repo.update_association_repetitions(
            session, language_function_id, concept_id, data
        )

    async def remove_concept_from_function(
        self, session: AsyncSession, language_function_id: UUID, concept_id: UUID
    ) -> None:
        await self.language_function_repo.remove_concept_association(session, language_function_id, concept_id)

    async def delete_language_function(self, session: AsyncSession, language_function_id: UUID) -> None:
        await self.language_function_repo.delete_by_uuid(session, language_function_id)

    # async def search(self, session: AsyncSession, query: str, limit: int = 20) -> Sequence[Concept]:
    #     return await self.concept_repo.search(session, query, limit=limit)

    async def list_by_level_enriched(
        self, session: AsyncSession, level_id: UUID, offset: int = 0, limit: int = 100
    ) -> Sequence[EnrichedLanguageFunctionRead]:
        return await self.language_function_repo.list_by_level_with_name(session, level_id, offset, limit)

    async def import_functions(
        self, session: AsyncSession, project_id: UUID, concept_project_id: UUID | None, file: UploadFile
    ) -> ImportFunctionsResult:
        content = await file.read()
        try:
            data = json.loads(content)
        except json.JSONDecodeError:
            raise UserFacingError("Invalid JSON file.")

        imported_level_ids = []
        imported_function_ids = []

        try:
            # dict with top-level keys 'levels', 'functions'
            if isinstance(data, dict):
                levels_payload = data.get("levels")
                functions_payload = data.get("functions")

                # Check that levels and functions are lists
                if not isinstance(levels_payload, list) or not isinstance(functions_payload, list):
                    raise UserFacingError("Invalid import format. Expected 'levels' and 'functions' arrays.")

                # Ensure level_order exists and is a float or integer
                for level_data in levels_payload:
                    if "level_order" not in level_data:
                        raise UserFacingError("Missing level_order in a level entry.")
                    if not isinstance(level_data.get("level_order"), (int, float)):
                        raise UserFacingError("Invalid level_order in a level entry. Expected an integer or float.")

                # Create levels and map provided level_id -> created level UUID
                provided_level_id_to_created_id: dict[str, UUID] = {}

                # Ensure unique level_ids (ignore missing/None)
                level_ids = [str(level_data.get("level_id")) for level_data in levels_payload]
                if len(level_ids) != len(set(level_ids)):
                    raise UserFacingError("Duplicate level_ids found in the import file.")

                # Preserve provided order if present
                sorted_levels = sorted(
                    levels_payload,
                    key=lambda l: l.get("level_order", 0),
                )

                for level_data in sorted_levels:
                    level_name = level_data.get("level_name")

                    # Check that level_name exists and is a non-empty string
                    if not level_name:
                        raise UserFacingError("Missing level_name in a level entry.")
                    if not isinstance(level_name, str):
                        raise UserFacingError("Invalid level_name in a level entry. Expected a string.")

                    description = level_data.get("description", "")

                    # Check that description is a string
                    if not isinstance(description, str):
                        raise UserFacingError("Invalid description in a level entry. Expected a string.")

                    level = await self.level_repo.create_level(
                        session, LevelCreate(project_id=project_id, name=level_name, description=description)
                    )
                    imported_level_ids.append(level.id)

                    provided_level_id = level_data.get("level_id")
                    if provided_level_id:
                        provided_level_id_to_created_id[str(provided_level_id)] = level.id

                # Ensure function_order exists and is a float or integer
                for function_data in functions_payload:
                    if "function_order" not in function_data:
                        raise UserFacingError("Missing function_order in a function entry.")
                    if not isinstance(function_data.get("function_order"), (int, float)):
                        raise UserFacingError(
                            "Invalid function_order in a function entry. Expected an integer or float."
                        )

                # Group functions by provided level_id, preserve function_order if provided
                sorted_functions = sorted(functions_payload, key=lambda f: f.get("function_order", 0))

                # Track concepts used within this import
                used_concept_ids_in_file: set[str] = set()

                for function_data in sorted_functions:
                    function_name = function_data.get("function_name")

                    # Check that function_name exists and is a non-empty string
                    if not function_name:
                        raise UserFacingError("Missing function_name in a function entry.")
                    if not isinstance(function_name, str):
                        raise UserFacingError("Invalid function_name in a function entry. Expected a string.")

                    provided_level_id = function_data.get("level_id")
                    if not provided_level_id:
                        raise UserFacingError(
                            f"Missing level_id for function '{function_name}'. Ensure functions reference a level from 'levels'."
                        )

                    if not isinstance(provided_level_id, str):
                        raise UserFacingError("Invalid level_id in a function entry. Expected a string.")

                    created_level_id = provided_level_id_to_created_id.get(str(provided_level_id))
                    if not created_level_id:
                        raise UserFacingError(
                            f"No matching level found for function '{function_name}' with level_id '{provided_level_id}'."
                        )

                    language_function_data = LanguageFunctionCreate(level_id=created_level_id)
                    language_function = await self.language_function_repo.create_language_function(
                        session, language_function_data
                    )

                    version_data = FunctionVersionCreate(
                        language_function_id=language_function.id,
                        name=function_name,
                        description=function_data.get("description", ""),
                        version_id=0,
                    )
                    await self.version_repo.create(session, version_data)
                    imported_function_ids.append(language_function.id)

                    # Associated concepts are optional but require a concept project id
                    associated_concepts = function_data.get("associated_concepts", [])
                    if associated_concepts and not concept_project_id:
                        raise UserFacingError("Associated concepts are not allowed without a concept project.")

                    # Check that associated_concepts is a list
                    if not isinstance(associated_concepts, list):
                        raise UserFacingError("Invalid associated_concepts in a function entry. Expected a list.")

                    for concept_data in associated_concepts:
                        concept_id_str = concept_data.get("concept_id")
                        repetitions = concept_data.get("repetitions", 4)
                        order_index = concept_data.get("order_index")

                        # Check that concept_id exists and is a string
                        if not concept_id_str:
                            raise UserFacingError(
                                f"Missing concept_id in an associated concept entry for function {function_name}."
                            )

                        if not isinstance(concept_id_str, str):
                            raise UserFacingError(
                                "Invalid concept_id in an associated concept entry. Expected a string."
                            )

                        # Check that repetitions is an integer between 2 and 6
                        if not isinstance(repetitions, int):
                            raise UserFacingError(
                                "Invalid repetitions in an associated concept entry. Expected an integer."
                            )

                        if not 2 <= int(repetitions) <= 6:
                            raise UserFacingError(f"Repetitions for concept {concept_id_str} must be between 2 and 6.")

                        # Check that order_index is a float or integer
                        if not isinstance(order_index, (int, float)):
                            raise UserFacingError(
                                "Invalid order_index in an associated concept entry. Expected an integer or float."
                            )

                        # Check that the concept exists
                        try:
                            concept = await self.learning_concept_repo.get_by_uuid(session, UUID(concept_id_str))
                        except:
                            raise UserFacingError(f"Concept with id '{concept_id_str}' not found.")

                        # Check that the concept belongs to the associated concept project
                        if concept_project_id and concept.project_id != concept_project_id:
                            raise UserFacingError(
                                f"Concept with id '{concept_id_str}' does not belong to the associated concept project."
                            )

                        # Enforce that a concept only appears once in this import payload across all functions
                        if concept_id_str in used_concept_ids_in_file:
                            raise UserFacingError(
                                f"Concept '{concept_id_str}' associated with more than one function in the same import file."
                            )
                        used_concept_ids_in_file.add(concept_id_str)

                        await self.language_function_repo.add_concept_association(
                            session, language_function.id, concept.id
                        )

                        # Update repetitions
                        await self.language_function_repo.update_association_repetitions(
                            session,
                            language_function.id,
                            concept.id,
                            ConceptFunctionAssociationUpdateRepetitions(repetitions=repetitions),
                        )

                        # Update order index
                        if order_index is not None:
                            await self.language_function_repo.update_association_order_index(
                                session,
                                language_function.id,
                                concept.id,
                                ConceptFunctionAssociationUpdateOrderIndex(order_index=float(order_index)),
                            )
            else:
                raise UserFacingError(
                    "Invalid import format. Expected an array or an object with 'levels' and 'functions'."
                )

        except Exception as e:
            raise UserFacingError(f"Error importing functions: {e}")

        return ImportFunctionsResult(
            imported_level_ids=imported_level_ids,
            imported_function_ids=imported_function_ids,
        )

    # async def bulk_delete(self, session: AsyncSession, concept_ids: Sequence[UUID]) -> None:
    #     await self.concept_repo.bulk_delete(session, concept_ids)
