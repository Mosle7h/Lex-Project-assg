import json
import re
from typing import Annotated, Sequence
from uuid import UUID

import pandas as pd
from fastapi import Depends, UploadFile
from tqdm import tqdm

from aralects.errors import UserFacingError
from aralects.models.sentences.schema import (
    ImportSentencesResult,
    SentenceListItem,
    SentenceArabicVariationsUpdate,
    SentenceConceptAssociationCreate,
    SentenceCreate,
    SentenceDialogsUpdate,
    SentenceEnglishVariationsUpdate,
    SentenceExternalIdUpdate,
    SentenceLinkedConceptRead,
    SentenceFlagCreate,
    SentenceFlagUpdate,
    SentenceRead,
    SentenceSearchFilters,
    SentenceTitleUpdate,
    SentenceWithContentRead,
    SentenceWordsUpdate,
    SentenceLinkedTopicsUpdate,
    SentenceListTitleByWordform,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.sentence_association import SentenceConceptAssociationRepository
from aralects.repositories.sentence import SentenceRepository
from aralects.services.learning_concept import LearningConceptService
from aralects.services.sentence_flag import SentenceFlagService


class SentenceService:
    sentence_repo: SentenceRepository
    learning_concept_service: LearningConceptService
    flag_service: SentenceFlagService
    sentence_association_repo: SentenceConceptAssociationRepository
    
    def __init__(
        self,
        sentence_repo: Annotated[SentenceRepository, Depends(SentenceRepository)],
        learning_concept_service: Annotated[LearningConceptService, Depends(LearningConceptService)],
        flag_service: Annotated[SentenceFlagService, Depends(SentenceFlagService)],
        sentence_association_repo: Annotated[SentenceConceptAssociationRepository, Depends(SentenceConceptAssociationRepository)],
    ) -> None:
        self.sentence_repo = sentence_repo
        self.learning_concept_service = learning_concept_service
        self.flag_service = flag_service
        self.sentence_association_repo = sentence_association_repo

    async def list_sentences(self, session: AsyncSession, sentence_project_id: UUID) -> Sequence[SentenceRead]:
        sentences = await self.sentence_repo.list_by_project(session, sentence_project_id)
        return [SentenceRead.model_validate(sentence) for sentence in sentences]

    async def list_sentences_minimal(
        self, session: AsyncSession, sentence_project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[SentenceListItem]:
        return await self.sentence_repo.list_minimal_by_project(session, sentence_project_id, offset, limit)

    async def list_sentence_ids_and_titles_by_wordform(
        self, session: AsyncSession, project_id: UUID, wordform: str
    ) -> Sequence[SentenceListTitleByWordform]:
        return await self.sentence_repo.list_id_title_by_wordform(session, project_id, wordform)

    async def list_sentence_ids_and_titles_by_subgloss(
        self, session: AsyncSession, project_id: UUID, subgloss: str
    ) -> Sequence[SentenceListTitleByWordform]:
        return await self.sentence_repo.list_id_title_by_subgloss(session, project_id, subgloss)

    async def list_sentence_ids_with_unmatched_lexemes(
        self, session: AsyncSession, project_id: UUID
    ) -> Sequence[UUID]:
        return await self.sentence_repo.list_sentence_ids_with_unmatched_lexemes(session, project_id)

    async def create_sentence(self, session: AsyncSession, data: SentenceCreate) -> SentenceRead:
        sentence = await self.sentence_repo.create(session, data)
        return SentenceRead.model_validate(sentence)

    async def get_sentence_with_content(self, session: AsyncSession, sentence_id: UUID) -> SentenceWithContentRead:
        sentence = await self.sentence_repo.get_with_content(session, sentence_id)
        # Build frequencies for linked concepts from eager-loaded associations in the sentence
        freq_map = {assoc.concept_id: assoc.frequency for assoc in getattr(sentence, "concept_associations", [])}

        # Build linked_concepts payload using eager-loaded concepts and freq_map
        linked: list[SentenceLinkedConceptRead] = []
        for lc in getattr(sentence, "learning_concepts", []):
            # latest_version is eager-loaded; use its name/subtitle as title/subtitle
            version = getattr(lc, "latest_version", None)
            title = version.name if version else ""
            subtitle = version.subtitle if version else None

            linked.append(
                SentenceLinkedConceptRead(
                    concept_id=lc.id,
                    frequency=freq_map.get(lc.id, 1),
                    title=title,
                    subtitle=subtitle,
                )
            )

        payload = SentenceWithContentRead.from_sentence(sentence)
        payload.linked_concepts = linked
        return payload

    async def update_sentence_title(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceTitleUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_title(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def update_sentence_flag(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceFlagUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_flag(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def update_sentence_words(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceWordsUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_words(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def bulk_replace_wordforms(
        self,
        session: AsyncSession,
        project_id: UUID,
        sentence_ids:list[UUID],
        old_wordform: str,
        new_wordform: str,
    ) -> int:
        return await self.sentence_repo.bulk_replace_wordforms(
            session, project_id, sentence_ids, old_wordform, new_wordform
        )

    async def bulk_replace_subglosses(
        self,
        session: AsyncSession,
        project_id: UUID,
        sentence_ids: list[UUID],
        old_subgloss: str,
        new_subgloss: str,
    ) -> int:
        return await self.sentence_repo.bulk_replace_subglosses(
            session, project_id, sentence_ids, old_subgloss, new_subgloss
        )


    async def update_sentence_english_variations(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceEnglishVariationsUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_english_variations(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def update_sentence_arabic_variations(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceArabicVariationsUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_arabic_variations(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def update_sentence_dialogs(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceDialogsUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_dialogs(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def update_sentence_linked_topics(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceLinkedTopicsUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_linked_topics(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def update_sentence_external_id(
        self, session: AsyncSession, sentence_id: UUID, data: SentenceExternalIdUpdate
    ) -> SentenceRead:
        sentence = await self.sentence_repo.update_sentence_external_id(session, sentence_id, data)
        return SentenceRead.model_validate(sentence)

    async def delete_sentence(self, session: AsyncSession, sentence_id: UUID) -> None:
        await self.sentence_repo.delete_by_uuid(session, sentence_id)

    async def search_sentence_ids(
        self,
        session: AsyncSession,
        project_id: UUID,
        filters: SentenceSearchFilters,
        offset: int = 0,
        limit: int | None = None,
    ) -> Sequence[UUID]:
        return await self.sentence_repo.search_by_filters(session, project_id, filters, offset, limit)

    async def add_concept_association(
        self, session: AsyncSession, sentence_id: UUID, concept_id: UUID, frequency: int
    ) -> None:
        data = SentenceConceptAssociationCreate(sentence_id=sentence_id, concept_id=concept_id, frequency=frequency)
        await self.sentence_repo.add_concept_association(session, data)

    async def update_concept_association_frequency(
        self, session: AsyncSession, sentence_id: UUID, concept_id: UUID, frequency: int
    ) -> None:
        await self.sentence_repo.update_concept_association_frequency(session, sentence_id, concept_id, frequency)

    async def remove_concept_association(self, session: AsyncSession, sentence_id: UUID, concept_id: UUID) -> None:
        await self.sentence_repo.remove_concept_association(session, sentence_id, concept_id)

    async def _validate_json_file(self, session: AsyncSession, project_id: UUID, df: pd.DataFrame) -> None:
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

        def is_valid_external_id(x: str) -> bool:
            """Accept a UUID or a 64-char hex string, otherwise any non-empty string."""
            if isinstance(x, str):
                if is_valid_uuid(x):
                    return True
                if re.fullmatch(r"[0-9a-fA-F]{64}", x):
                    return True
                return x.strip() != ""
            return False

        # Check if the file is empty
        if df.empty:
            raise UserFacingError("JSON file is empty or invalid.")

        # Check if the file has the required columns
        required_columns = {
            "external_id",
            "title",
            "tokens",
            "sentence_words",
            "linked_concepts",
            "english_sentence_variants",
            "arabic_sentence_variants",
            "dialogs",
        }
        df_columns_set = set(df.columns.tolist())

        # Allow optional extra columns (e.g., 'flag'), but ensure required ones exist
        if not required_columns.issubset(df_columns_set):
            missing = sorted(list(required_columns - df_columns_set))
            raise UserFacingError(
                f"JSON file is missing required columns: {missing}. Found: {df.columns.tolist()}. Please check the file and try again."
            )

        # Check if there is duplicate external_id
        if df["external_id"].duplicated().any():
            raise UserFacingError("JSON file contains duplicate external_id. Please check the file and try again.")

        # Check if external_id is valid
        if not df["external_id"].apply(is_valid_external_id).all():
            raise UserFacingError("JSON file contains invalid external_id. Please check the file and try again.")

        # Check if title is a non-empty string
        if not df["title"].apply(lambda x: isinstance(x, str) and x != "").all():
            raise UserFacingError("JSON file contains invalid title. Please check the file and try again.")

        # Check if sentence_flag column exists; if so, it must be a string or null
        if "flag" in df.columns:
            # Accept strings or missing values
            if not df["flag"].apply(lambda x: isinstance(x, str) or pd.isna(x)).all():
                raise UserFacingError("JSON file contains invalid flag. Please check the file and try again.")

        # Check if tokens is a list of strings
        if not df["tokens"].apply(lambda x: isinstance(x, list) and all(isinstance(item, str) for item in x)).all():
            raise UserFacingError("JSON file contains invalid tokens. Please check the file and try again.")

        # Check if sentence_words is a list
        if not df["sentence_words"].apply(lambda x: isinstance(x, list)).all():
            raise UserFacingError("JSON file contains invalid sentence_words. Please check the file and try again.")

        # Check if linked_concepts is a list
        if not df["linked_concepts"].apply(lambda x: isinstance(x, list)).all():
            raise UserFacingError("JSON file contains invalid linked_concepts. Please check the file and try again.")

        # Check that all linked concept_ids exist in the system
        existing_concepts_ids = await self.learning_concept_service.list_concepts_ids(session)
        existing_concept_ids = {str(c) for c in existing_concepts_ids}
        json_concept_ids: list[str] = []

        for arr in df["linked_concepts"]:
            # Check for duplicate concept_ids within each row
            ids_in_row = [
                item.get("concept_id")
                for item in arr
                if isinstance(item, dict) and isinstance(item.get("concept_id"), str)
            ]
            if len(ids_in_row) != len(set(ids_in_row)):
                raise UserFacingError(
                    "JSON file contains duplicate concept_id(s) within a sentence's linked_concepts. Please check the file and try again."
                )

            # Validate presence/type
            for item in arr:
                if not isinstance(item, dict) or not isinstance(item.get("concept_id"), str):
                    raise UserFacingError(
                        "JSON file contains invalid linked_concepts (missing 'concept_id'). Please check the file and try again."
                    )
                json_concept_ids.append(item["concept_id"])

        # Ensure all referenced concept IDs exist
        if not set(json_concept_ids).issubset(existing_concept_ids):
            raise UserFacingError(
                "JSON file contains concept_id(s) that do not exist. Please check the file and try again."
            )

        # Check if english_sentence_variants is a list
        if not df["english_sentence_variants"].apply(lambda x: isinstance(x, list)).all():
            raise UserFacingError(
                "JSON file contains invalid english_sentence_variants. Please check the file and try again."
            )

        # Check if arabic_sentence_variants is a list
        if not df["arabic_sentence_variants"].apply(lambda x: isinstance(x, list)).all():
            raise UserFacingError(
                "JSON file contains invalid arabic_sentence_variants. Please check the file and try again."
            )

        # Check if dialogs is a list
        if not df["dialogs"].apply(lambda x: isinstance(x, list)).all():
            raise UserFacingError("JSON file contains invalid dialogs. Please check the file and try again.")

        # Check if linked_topics is a list of strings or missing (None/NaN) if exists
        if "linked_topics" in df.columns:
            if not df["linked_topics"].apply(
                lambda x: (
                    (isinstance(x, list) and all(isinstance(item, str) for item in x))
                    or (not isinstance(x, list) and pd.isna(x))
                )
            ).all():
                raise UserFacingError(
                    "JSON file contains invalid linked_topics (not a list of strings). Please check the file and try again."
                )

    async def _read_json_file(self, session: AsyncSession, project_id: UUID, file: UploadFile) -> pd.DataFrame:
        # Read the file and convert it to a pandas DataFrame
        content = await file.read()
        data = json.loads(content)
        json_df = pd.json_normalize(data)

        # Validate the DataFrame
        await self._validate_json_file(session, project_id, json_df)

        return json_df

    async def import_sentences(
        self: "SentenceService", session: AsyncSession, project_id: UUID, file: UploadFile
    ) -> ImportSentencesResult:
        json_df = await self._read_json_file(session, project_id, file)
        imported_sentence_ids: list[UUID] = []

        # Prepare existing flags map for quick lookup (case-insensitive name -> id)
        existing_flags = await self.flag_service.list_sentence_flags(session, project_id)
        flag_by_name: dict[str, UUID] = {f.name.strip().lower(): f.id for f in existing_flags}

        async def get_or_create_flag_id(flag_name: str) -> UUID:
            # Use case-insensitive match on name within the same project
            key = flag_name.strip().lower()
            if key in flag_by_name:
                return flag_by_name[key]
            created = await self.flag_service.create_sentence_flag(
                session, SentenceFlagCreate(project_id=project_id, name=flag_name)
            )
            flag_by_name[key] = created.id
            return created.id

        batch_size = 1000
        buffer: list[tuple[int, SentenceCreate]] = []
        # Map dataframe index to the sentence_id we create, per batch
        for idx, row in tqdm(json_df.iterrows()):
            title: str = row["title"][:255]
            words: list[dict] = row["sentence_words"] or []
            english_variations: list[str] = row["english_sentence_variants"] or []
            arabic_variations: list[list[dict]] = row["arabic_sentence_variants"] or []
            dialogs: list[dict] = row["dialogs"] or []
            if "linked_topics" in row and isinstance(row["linked_topics"], list):
                linked_topics: list[str] = row["linked_topics"]
            else:
                linked_topics = []
            external_id: str = row["external_id"]
            flag_name: str | None = None
            if "flag" in row and isinstance(row["flag"], str):
                name = row["flag"].strip()
                flag_name = name if name != "" else None
            flag_id: UUID | None = None
            if flag_name is not None:
                flag_id = await get_or_create_flag_id(flag_name)

            buffer.append(
                (
                    idx,
                    SentenceCreate(
                        project_id=project_id,
                        flag_id=flag_id,
                        title=title,
                        words=words,
                        english_variations=english_variations,
                        arabic_variations=arabic_variations,
                        dialogs=dialogs,
                        linked_topics=linked_topics,
                        external_id=external_id,
                    ),
                )
            )

            if len(buffer) >= batch_size:
                # create_many expects just the models
                created_batch = await self.sentence_repo.create_many(session, [m for _, m in buffer])
                # Build a map from df index to created id (same order)
                idx_to_id = {df_idx: created.id for (df_idx, _), created in zip(buffer, created_batch)}
                # Collect assoc rows
                assoc_rows: list[dict] = []
                for df_idx, _model in buffer:
                    created_id = idx_to_id[df_idx]
                    linked_concepts: list[dict] = json_df.loc[df_idx, "linked_concepts"] or []
                    for assoc in linked_concepts:
                        concept_id_str = assoc.get("concept_id")
                        frequency = assoc.get("frequency", 1)
                        if isinstance(concept_id_str, str):
                            assoc_rows.append(
                                {
                                    "sentence_id": created_id,
                                    "concept_id": UUID(concept_id_str),
                                    "frequency": int(frequency) if isinstance(frequency, int) else 1,
                                }
                            )
                    imported_sentence_ids.append(created_id)

                # Bulk insert associations
                assoc_models = [
                    SentenceConceptAssociationCreate(
                        sentence_id=row["sentence_id"],
                        concept_id=row["concept_id"],
                        frequency=row["frequency"],
                    )
                    for row in assoc_rows
                ]
                await self.sentence_association_repo.create_many(session, assoc_models)
  
                buffer.clear()

        # Handle remaining buffer
        if buffer:
            created_batch = await self.sentence_repo.create_many(session, [m for _, m in buffer])
            idx_to_id = {df_idx: created.id for (df_idx, _), created in zip(buffer, created_batch)}
            assoc_rows = []
            for df_idx, _model in buffer:
                created_id = idx_to_id[df_idx]
                linked_concepts = json_df.loc[df_idx, "linked_concepts"] or []
                for assoc in linked_concepts:
                    concept_id_str = assoc.get("concept_id")
                    frequency = assoc.get("frequency", 1)
                    if isinstance(concept_id_str, str):
                        assoc_rows.append(
                            {
                                "sentence_id": created_id,
                                "concept_id": UUID(concept_id_str),
                                "frequency": int(frequency) if isinstance(frequency, int) else 1,
                            }
                        )
                imported_sentence_ids.append(created_id)
            assoc_models = [
                SentenceConceptAssociationCreate(
                    sentence_id=row["sentence_id"],
                    concept_id=row["concept_id"],
                    frequency=row["frequency"],
                )
                for row in assoc_rows
            ]
            await self.sentence_association_repo.create_many(session, assoc_models)

        return ImportSentencesResult(imported_sentence_ids=imported_sentence_ids)
