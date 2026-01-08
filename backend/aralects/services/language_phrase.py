from __future__ import annotations

import json
from typing import Sequence
from uuid import UUID

import pandas as pd
from fastapi import Depends, UploadFile

from aralects.errors import UserFacingError
from aralects.models.language_phrase.schema import (
    ImportPhrasesResult,
    LanguagePhraseContentUpdate,
    LanguagePhraseCreate,
    LanguagePhraseFlagUpdate,
    LanguagePhraseGroupUpdate,
    LanguagePhraseLinkedWordsUpdate,
    LanguagePhraseRead,
    LanguagePhraseUpdateWithOrderIndex,
)
from aralects.repositories.base import AsyncSession
from aralects.repositories.language_phrase import LanguagePhraseRepository


class LanguagePhraseService:
    phrase_repo: LanguagePhraseRepository

    def __init__(self, phrase_repo: LanguagePhraseRepository = Depends(LanguagePhraseRepository)) -> None:
        self.phrase_repo = phrase_repo

    async def create_phrase(self, session: AsyncSession, data: LanguagePhraseCreate) -> LanguagePhraseRead:
        phrase = await self.phrase_repo.create_language_phrase(session, data)
        return LanguagePhraseRead.model_validate(phrase)

    async def get_phrase(self, session: AsyncSession, phrase_id: UUID) -> LanguagePhraseRead:
        phrase = await self.phrase_repo.get_by_uuid(session, phrase_id)
        return LanguagePhraseRead.model_validate(phrase)

    async def list_by_project(
        self, session: AsyncSession, project_id: UUID, offset: int = 0, limit: int | None = None
    ) -> Sequence[LanguagePhraseRead]:
        phrases = await self.phrase_repo.list_by_project(session, project_id, offset, limit)
        return [LanguagePhraseRead.model_validate(p) for p in phrases]

    async def update_phrase_group(
        self, session: AsyncSession, phrase_id: UUID, data: LanguagePhraseGroupUpdate
    ) -> LanguagePhraseRead:
        # Determine next order index for the target group/ungrouped scope
        current = await self.phrase_repo.get_by_uuid(session, phrase_id)
        order_index = await self.phrase_repo.get_next_order_index(session, current.project_id, data.group_id)

        # Update order index first to avoid constraint conflicts, then update group
        await self.phrase_repo.update_language_phrase_order_index(
            session, phrase_id, LanguagePhraseUpdateWithOrderIndex(order_index=order_index)
        )
        phrase = await self.phrase_repo.update_by_uuid(session, phrase_id, data)
        return LanguagePhraseRead.model_validate(phrase)

    async def update_phrase_flag(
        self, session: AsyncSession, phrase_id: UUID, data: LanguagePhraseFlagUpdate
    ) -> LanguagePhraseRead:
        phrase = await self.phrase_repo.update_by_uuid(session, phrase_id, data)
        return LanguagePhraseRead.model_validate(phrase)

    async def update_phrase_content(
        self, session: AsyncSession, phrase_id: UUID, data: LanguagePhraseContentUpdate
    ) -> LanguagePhraseRead:
        phrase = await self.phrase_repo.update_by_uuid(session, phrase_id, data)
        return LanguagePhraseRead.model_validate(phrase)

    async def update_phrase_order_index(
        self, session: AsyncSession, phrase_id: UUID, data: LanguagePhraseUpdateWithOrderIndex
    ) -> LanguagePhraseRead:
        phrase = await self.phrase_repo.update_language_phrase_order_index(session, phrase_id, data)
        return LanguagePhraseRead.model_validate(phrase)

    async def update_phrase_linked_words(
        self, session: AsyncSession, phrase_id: UUID, data: LanguagePhraseLinkedWordsUpdate
    ) -> LanguagePhraseRead:
        phrase = await self.phrase_repo.update_language_phrase_linked_words(session, phrase_id, data)
        return LanguagePhraseRead.model_validate(phrase)

    async def delete_phrase(self, session: AsyncSession, phrase_id: UUID) -> None:
        await self.phrase_repo.delete_by_uuid(session, phrase_id)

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

        # Check if the file is empty
        if df.empty:
            raise UserFacingError("JSON file is empty or invalid.")

        # Check if the file has the required columns
        required_columns = ["group_name", "group_id", "group_order", "phrases"]
        df_columns = df.columns.tolist()
        missing_columns = [col for col in required_columns if col not in df_columns]
        if missing_columns:
            raise UserFacingError(f"JSON file is missing required columns: {missing_columns}")

        # Check if column values are valid
        # Validate presence (allow group_id to be null as it indicates ungrouped)
        for column in df.columns:
            if column == "group_id":
                continue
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

        # Validating phrases
        # Check if phrases is a list of dicts
        if not df["phrases"].apply(lambda x: isinstance(x, list) and all(isinstance(y, dict) for y in x)).all():
            raise UserFacingError(
                "JSON file contains invalid phrases (not an array of objects). Please check the file and try again."
            )

        required_phrase_columns = [
            "gloss",
            "linked_words",
        ]
        phrase_id_list = []
        for phrases in df["phrases"]:
            phrase_order_list = []
            for phrase in phrases:
                # Check if phrase has the required columns
                phrase_columns = list(phrase.keys())
                if not all(column in phrase_columns for column in required_phrase_columns):
                    raise UserFacingError(
                        f"JSON file does not contain the required columns for phrases. Expected: {required_phrase_columns}, Found: {phrase_columns}. Please check the file and try again."
                    )

                # Check if phrase_id is a valid UUID
                if not is_valid_uuid(phrase["phrase_id"]):
                    raise UserFacingError(
                        "JSON file contains invalid phrase_id (not a valid UUID). Please check the file and try again."
                    )

                phrase_id_list.append(phrase["phrase_id"])

                # Check if gloss is a valid non-empty string
                if not isinstance(phrase["gloss"], str) or phrase["gloss"].strip() == "":
                    raise UserFacingError(
                        "JSON file contains invalid gloss (not a non-empty string). Please check the file and try again."
                    )

                # Check if linked_words is a list of dicts
                if not isinstance(phrase["linked_words"], list) or not all(
                    isinstance(y, dict) for y in phrase["linked_words"]
                ):
                    raise UserFacingError(
                        "JSON file contains invalid linked_words (not an array of objects). Please check the file and try again."
                    )

                # Check if phrase_order is a valid float
                if not isinstance(phrase["phrase_order"], (int, float)):
                    raise UserFacingError(
                        "JSON file contains invalid phrase_order (not a number). Please check the file and try again."
                    )

                phrase_order_list.append(phrase["phrase_order"])

            # Check if phrase_order is unique
            if len(set(phrase_order_list)) != len(phrase_order_list):
                raise UserFacingError("JSON file contains duplicate phrase_order. Please check the file and try again.")

        # Check if the current project has the exact same phrases as the json file
        current_phrases = await self.phrase_repo.list_by_project(session, project_id)
        current_phrase_ids = [str(phrase.id) for phrase in current_phrases]

        if set(current_phrase_ids) != set(phrase_id_list):
            raise UserFacingError(
                "JSON file contains phrases that do not exist in the project. Please check the file and try again."
            )

    async def _read_json_file(self, session: AsyncSession, project_id: UUID, file: UploadFile) -> pd.DataFrame:
        # Read the file and convert it to a pandas DataFrame
        content = await file.read()
        data = json.loads(content)
        json_df = pd.json_normalize(data)

        # Validate the DataFrame
        await self._validate_json_file(session, project_id, json_df)

        return json_df

    async def bulk_update_phrases(
        self, session: AsyncSession, project_id: UUID, file: UploadFile
    ) -> ImportPhrasesResult:
        # Read the file and convert it to a pandas DataFrame
        json_df = await self._read_json_file(session, project_id, file)

        # Get the current phrases
        current_phrases = await self.phrase_repo.list_by_project(session, project_id)

        imported_phrase_ids: list[UUID] = []
        for _, row in json_df.iterrows():
            phrases = row["phrases"]

            # Update phrase if it exists
            for phrase in phrases:
                phrase_id = phrase["phrase_id"]
                gloss = phrase["gloss"]
                linked_words = phrase["linked_words"]

                # Update phrase if it exists
                # update gloss
                await self.update_phrase_content(
                    session,
                    phrase_id,
                    LanguagePhraseContentUpdate(gloss=gloss),
                )
                # update linked words
                await self.update_phrase_linked_words(
                    session,
                    phrase_id,
                    LanguagePhraseLinkedWordsUpdate(linked_words=linked_words),
                )

                imported_phrase_ids.append(phrase_id)

        return ImportPhrasesResult(imported_phrase_ids=imported_phrase_ids)
