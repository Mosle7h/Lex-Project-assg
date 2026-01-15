from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class LexiconProjectBase(BaseModel):
    name: str
    organization_id: UUID


class LexiconProjectCreate(LexiconProjectBase): ...


class LexiconProjectUpdate(BaseModel):
    name: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LexiconProjectRead(LexiconProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class RootBase(BaseModel):
    root: str
    project_id: UUID


class RootCreate(RootBase): ...


class RootUpdate(BaseModel):
    root: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class RootRead(RootBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class LexemeBase(BaseModel):
    lemma: str
    pos: str
    gloss: str
    gloss_msa: str | None = None
    root_id: UUID


class LexemeCreate(LexemeBase): ...


class LexemeUpdate(BaseModel):
    lemma: str | None = None
    pos: str | None = None
    gloss: str | None = None
    gloss_msa: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LexemeRead(LexemeBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class InflectionBase(BaseModel):
    form: str
    analysis: str | None = None
    features: str | None = None
    pronunciation: str | None = None
    lexeme_id: UUID


class InflectionCreate(InflectionBase): ...


class InflectionUpdate(BaseModel):
    form: str | None = None
    analysis: str | None = None
    features: str | None = None
    pronunciation: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class InflectionRead(InflectionBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime
