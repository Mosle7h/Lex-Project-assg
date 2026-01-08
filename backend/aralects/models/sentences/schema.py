from datetime import datetime
from uuid import UUID
from typing import TypedDict

from pydantic import BaseModel, ConfigDict, Field

from aralects.models.sentences.model import Sentence


# SentenceProject Schemas
class SentenceProjectBase(BaseModel):
    name: str = Field(..., max_length=255)
    organization_id: UUID


class SentenceProjectCreate(SentenceProjectBase): ...


class SentenceProjectUpdate(BaseModel):
    name: str = Field(..., max_length=255)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceProjectRead(SentenceProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class SentenceProjectCreateResult(BaseModel):
    project: SentenceProjectRead


# SentenceFlag Schemas
class SentenceFlagBase(BaseModel):
    project_id: UUID
    name: str = Field(..., max_length=255)


class SentenceFlagCreate(SentenceFlagBase): ...


class SentenceFlagNameUpdate(BaseModel):
    name: str = Field(..., max_length=255)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceFlagRead(SentenceFlagBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


# Sentence Schemas
class SentenceBase(BaseModel):
    project_id: UUID
    flag_id: UUID | None = None


class SentenceCreate(SentenceBase):
    title: str = Field(..., max_length=255)
    words: list[dict] = []
    linked_topics: list[str] = []
    english_variations: list[str] = []
    arabic_variations: list[list[dict]] = []
    dialogs: list[dict] = []
    external_id: str = Field(..., max_length=255)


class SentenceTitleUpdate(BaseModel):
    title: str = Field(..., max_length=255)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceWordsUpdate(BaseModel):
    words: list[dict]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceEnglishVariationsUpdate(BaseModel):
    english_variations: list[str]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceArabicVariationsUpdate(BaseModel):
    arabic_variations: list[list[dict]]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceDialogsUpdate(BaseModel):
    dialogs: list[dict]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceLinkedTopicsUpdate(BaseModel):
    linked_topics: list[str]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceFlagUpdate(BaseModel):
    flag_id: UUID | None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceExternalIdUpdate(BaseModel):
    external_id: str = Field(..., max_length=255)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceRead(SentenceBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    title: str = Field(..., max_length=255)
    words: list[dict]
    english_variations: list[str]
    arabic_variations: list[list[dict]]
    dialogs: list[dict]
    linked_topics: list[str]
    external_id: str | None
    created_at: datetime
    updated_at: datetime


class SentenceLinkedConceptRead(BaseModel):
    concept_id: UUID
    frequency: int
    title: str
    subtitle: str | None

    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceWithContentRead(SentenceRead):
    flag: SentenceFlagRead | None = None
    linked_concepts: list[SentenceLinkedConceptRead] = []

    @classmethod
    def from_sentence(cls, sentence: Sentence) -> "SentenceWithContentRead":
        flag = SentenceFlagRead.model_validate(sentence.flag) if sentence.flag_id else None

        return cls(
            project_id=sentence.project_id,
            id=sentence.id,
            title=sentence.title,
            words=sentence.words,
            english_variations=sentence.english_variations,
            arabic_variations=sentence.arabic_variations,
            dialogs=sentence.dialogs,
            linked_topics=sentence.linked_topics,
            external_id=sentence.external_id,
            created_at=sentence.created_at,
            updated_at=sentence.updated_at,
            flag_id=sentence.flag_id,
            flag=flag,
            linked_concepts=[],
        )


# SentenceConceptAssociation Schemas
class SentenceConceptAssociationCreate(BaseModel):
    sentence_id: UUID
    concept_id: UUID
    frequency: int = Field(..., ge=1)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class SentenceConceptAssociationUpdate(BaseModel):
    frequency: int = Field(..., ge=1)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class ImportSentencesResult(BaseModel):
    imported_sentence_ids: list[UUID] = []

class ExportLinkedConcept(TypedDict):
    concept_id: str
    frequency: int

class ExportSentencesResult(TypedDict):
    external_id: str
    title: str
    tokens: list[str]
    sentence_words: list[dict]
    linked_concepts: list[ExportLinkedConcept]
    english_sentence_variants: list[str]
    arabic_sentence_variants: list[list[dict]]
    flag: str | None
    dialogs: list[dict]
    linked_topics: list[str]

class SentenceListItem(BaseModel):
    id: UUID
    title: str
    flag_id: UUID | None = None
    flag_name: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")

class SentenceListTitleByWordform(BaseModel):
    id: UUID
    title: str
    occurrences: int
    model_config = ConfigDict(from_attributes=True, extra="ignore")

class SentenceSearchFilters(BaseModel):
    # Sentence Words section (JSONB array of objects)
    words_wordform: str | None = None
    words_subgloss: str | None = None
    words_meaning: str | None = None

    # Linked Concept (exact UUID match via association table)
    linked_concept_id: UUID | None = None

    # Linked Topic (exact string match in array)
    linked_topic: str | None = None

    # English Variant (contains search in array)
    english_variant: str | None = None

    # Arabic Variants section (JSONB array of arrays of objects)
    arabic_wordform: str | None = None
    arabic_subgloss: str | None = None
    arabic_meaning: str | None = None

    model_config = ConfigDict(from_attributes=True, extra="ignore")
