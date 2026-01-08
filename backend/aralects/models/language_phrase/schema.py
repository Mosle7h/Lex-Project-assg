from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


# PhraseProject Schemas
class PhraseProjectBase(BaseModel):
    name: Annotated[str, Field(max_length=255)]
    organization_id: UUID


class PhraseProjectCreate(PhraseProjectBase): ...


class PhraseProjectUpdate(BaseModel):
    name: Annotated[str, Field(max_length=255)]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class PhraseProjectRead(PhraseProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


# PhraseGroup Schemas
class PhraseGroupBase(BaseModel):
    project_id: UUID
    name: Annotated[str, Field(max_length=255)]


class PhraseGroupCreate(PhraseGroupBase): ...


class PhraseGroupCreateWithOrderIndex(PhraseGroupCreate):
    order_index: float


class PhraseGroupUpdate(BaseModel):
    name: Annotated[str | None, Field(max_length=255)] = None
    order_index: float | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class PhraseGroupRead(PhraseGroupBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    order_index: float
    created_at: datetime
    updated_at: datetime


# PhraseFlag Schemas
class PhraseFlagBase(BaseModel):
    project_id: UUID
    name: Annotated[str, Field(max_length=255)]


class PhraseFlagCreate(PhraseFlagBase): ...


class PhraseFlagUpdate(BaseModel):
    name: Annotated[str, Field(max_length=255)]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class PhraseFlagRead(PhraseFlagBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


# LanguagePhrase Schemas
class LanguagePhraseBase(BaseModel):
    project_id: UUID
    group_id: UUID | None = None
    flag_id: UUID | None = None


class LanguagePhraseCreate(LanguagePhraseBase):
    gloss: Annotated[str, Field(max_length=512)]
    linked_words: list[dict] = []


class LanguagePhraseCreateWithOrderIndex(LanguagePhraseCreate):
    order_index: float


class LanguagePhraseGroupUpdate(BaseModel):
    group_id: UUID | None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguagePhraseFlagUpdate(BaseModel):
    flag_id: UUID | None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguagePhraseLinkedWordsUpdate(BaseModel):
    linked_words: list[dict]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguagePhraseContentUpdate(BaseModel):
    gloss: Annotated[str, Field(max_length=512)]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguagePhraseUpdateWithOrderIndex(BaseModel):
    order_index: float
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguagePhraseRead(LanguagePhraseBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    order_index: float
    gloss: Annotated[str, Field(max_length=512)]
    linked_words: list[dict]
    created_at: datetime
    updated_at: datetime


# Import/export helpers
class ImportPhrasesResult(BaseModel):
    imported_phrase_ids: list[UUID] = []
