from datetime import datetime
from typing import Annotated, TypedDict
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from aralects.models.language_function.model import LanguageFunction, FunctionVersion


# FunctionLevelProject Schemas
class FunctionLevelProjectBase(BaseModel):
    name: str = Field(..., max_length=255)
    concept_project_id: UUID | None = None
    organization_id: UUID


class FunctionLevelProjectCreate(FunctionLevelProjectBase): ...


class ImportFunctionsResult(BaseModel):
    imported_level_ids: list[UUID] = []
    imported_function_ids: list[UUID] = []


class FunctionLevelProjectUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    concept_project_id: UUID | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class FunctionLevelProjectRead(FunctionLevelProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


# Level Schemas
class LevelBase(BaseModel):
    project_id: UUID
    name: str = Field(..., max_length=255)
    description: str


class LevelCreate(LevelBase): ...


class LevelCreateWithOrderIndex(LevelCreate):
    order_index: float


class LevelUpdate(BaseModel):
    name: Annotated[str | None, Field(max_length=255)] = None
    description: str | None = None
    order_index: float | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LevelRead(LevelBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    order_index: float
    created_at: datetime
    updated_at: datetime


# LanguageFunction Schemas
class LanguageFunctionBase(BaseModel):
    level_id: UUID


class LanguageFunctionCreate(LanguageFunctionBase): ...


class LanguageFunctionWithContentCreate(LanguageFunctionBase):
    name: str = Field(..., max_length=255)
    description: str


class LanguageFunctionCreateWithOrderIndex(LanguageFunctionCreate):
    order_index: float


class LanguageFunctionLevelUpdate(BaseModel):
    level_id: UUID | None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguageFunctionUpdateWithOrderIndex(BaseModel):
    order_index: float | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguageFunctionContentUpdate(BaseModel):
    name: Annotated[str, Field(max_length=255)]
    description: str

    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LanguageFunctionRead(LanguageFunctionBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    order_index: float
    created_at: datetime
    updated_at: datetime


class EnrichedLanguageFunctionRead(LanguageFunctionRead):
    name: str
    description: str

    @classmethod
    def from_language_function(cls, language_function: LanguageFunction) -> "EnrichedLanguageFunctionRead":
        version = language_function.latest_version
        return cls(
            level_id=language_function.level_id,
            id=language_function.id,
            order_index=language_function.order_index,
            created_at=language_function.created_at,
            updated_at=language_function.updated_at,
            name=version.name,
            description=version.description,
        )


class LanguageFunctionWithContentRead(LanguageFunctionRead):
    level: LevelRead | None = None
    version_id: int
    name: str
    description: str

    @classmethod
    def from_language_function(cls, language_function: LanguageFunction) -> "LanguageFunctionWithContentRead":
        level = LevelRead.model_validate(language_function.level)
        version = language_function.latest_version

        return cls(
            level_id=language_function.level_id,
            level=level,
            id=language_function.id,
            order_index=language_function.order_index,
            version_id=version.version_id,
            name=version.name,
            description=version.description,
            created_at=language_function.created_at,
            updated_at=version.created_at,
        )

    @classmethod
    def from_language_function_old(cls, language_function: LanguageFunction) -> "LanguageFunctionWithContentRead":
        level = LevelRead.model_validate(language_function.level)
        version = language_function.versions[0]

        return cls(
            level_id=language_function.level_id,
            level=level,
            id=language_function.id,
            order_index=language_function.order_index,
            version_id=version.version_id,
            name=version.name,
            description=version.description,
            created_at=language_function.created_at,
            updated_at=version.created_at,
        )

    @classmethod
    def from_function_and_version(
        cls, language_function: LanguageFunction, version: FunctionVersion
    ) -> "LanguageFunctionWithContentRead":
        level = LevelRead.model_validate(language_function.level)
        return cls(
            level_id=language_function.level_id,
            level=level,
            id=language_function.id,
            order_index=language_function.order_index,
            version_id=version.version_id,
            name=version.name,
            description=version.description,
            created_at=language_function.created_at,
            updated_at=version.created_at,
        )


# FunctionVersion Schemas
class FunctionVersionBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: str


class FunctionVersionCreate(FunctionVersionBase):
    language_function_id: UUID
    version_id: int


class FunctionVersionUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    description: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class FunctionVersionRead(FunctionVersionBase):
    model_config = ConfigDict(from_attributes=True)
    language_function_id: UUID
    version_id: int
    created_at: datetime
    updated_at: datetime


class ConceptFunctionAssociationUpdateOrderIndex(BaseModel):
    order_index: float | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class ConceptFunctionAssociationUpdateRepetitions(BaseModel):
    repetitions: int | None = Field(None, ge=2, le=6)
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class FunctionProjectCreateResult(BaseModel):
    project: FunctionLevelProjectRead
    import_result: ImportFunctionsResult | None = None


class ExportedConcept(TypedDict):
    concept_id: str
    name: str
    group_id: str | None
    subtitle: str | None
    short_description: str | None
    prompt_context: str
    linked_words: list[dict]
    arabic_lesson: str
    transliterated_lesson: str


class ExportedFunctionConceptAssociation(TypedDict):
    concept_id: str
    order_index: int
    repetitions: int


class ExportedFunction(TypedDict):
    function_id: str
    function_name: str
    description: str
    associated_concepts: list[ExportedFunctionConceptAssociation]
    level_id: str
    function_order: int


class ExportedLevel(TypedDict):
    level_name: str
    level_id: str
    description: str
    level_order: int


class ExportedConceptGroup(TypedDict):
    group_name: str
    group_id: str
    group_order: int


class ExportedFunctionProject(TypedDict):
    levels: list[ExportedLevel]
    concepts: list[ExportedConcept]
    functions: list[ExportedFunction]
    concept_groups: list[ExportedConceptGroup]
