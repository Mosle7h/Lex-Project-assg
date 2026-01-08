import logging
from datetime import datetime
from typing import Annotated, TypedDict
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from aralects.models.learning_concept.model import ConceptVersion, LearningConcept

logger = logging.getLogger(__name__)


# ConceptProject Schemas
class ConceptProjectBase(BaseModel):
    name: str = Field(..., max_length=255)
    system_prompt: str | None = None
    organization_id: UUID


class ConceptProjectCreate(ConceptProjectBase): ...


class ConceptProjectUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    system_prompt: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class ConceptProjectRead(ConceptProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


class ImportConceptsResult(BaseModel):
    imported_concept_ids: list[UUID] = []


class ConceptProjectCreateResult(BaseModel):
    project: ConceptProjectRead
    import_result: ImportConceptsResult | None = None


# ConceptGroup Schemas
class ConceptGroupBase(BaseModel):
    project_id: UUID
    name: str = Field(..., max_length=255)


class ConceptGroupCreate(ConceptGroupBase): ...


class ConceptGroupCreateWithOrderIndex(ConceptGroupCreate):
    order_index: float


class ConceptGroupUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    order_index: float | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class ConceptGroupRead(ConceptGroupBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    order_index: float
    created_at: datetime
    updated_at: datetime


# ConceptFlag Schemas
class ConceptFlagBase(BaseModel):
    project_id: UUID
    name: str = Field(..., max_length=255)


class ConceptFlagCreate(ConceptFlagBase): ...


class ConceptFlagUpdate(BaseModel):
    name: Annotated[str, Field(max_length=255)]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class ConceptFlagRead(ConceptFlagBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    created_at: datetime
    updated_at: datetime


# LearningConcept Schemas
class LearningConceptBase(BaseModel):
    project_id: UUID
    group_id: UUID | None = None
    flag_id: UUID | None = None
    # id: UUID | None = None


class LearningConceptCreate(LearningConceptBase):
    linked_words: list[dict] = []


class LearningConceptWithContentCreate(LearningConceptBase):
    name: Annotated[str, Field(max_length=255)]
    subtitle: Annotated[str | None, Field(max_length=255)] = None
    short_description: str | None = None
    prompt_context: str
    lesson: str = ""
    linked_words: list[dict] = []


class LearningConceptWithContentCreateWithUuids(LearningConceptWithContentCreate):
    id: UUID | None = None


class LearningConceptCreateWithOrderIndex(LearningConceptCreate):
    order_index: float


class LearningConceptGroupUpdate(BaseModel):
    group_id: UUID | None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LearningConceptLinkedWordsUpdate(BaseModel):
    linked_words: list[dict]
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LearningConceptUpdateWithOrderIndex(BaseModel):
    order_index: float
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LearningConceptFlagUpdate(BaseModel):
    flag_id: UUID | None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LearningConceptContentUpdate(BaseModel):
    name: Annotated[str, Field(max_length=255)]
    subtitle: Annotated[str, Field(max_length=255)]
    short_description: str
    prompt_context: str
    lesson: str

    model_config = ConfigDict(from_attributes=True, extra="ignore")


class LearningConceptRead(LearningConceptBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    order_index: float
    linked_words: list[dict]
    created_at: datetime
    updated_at: datetime

class EnrichedLearningConceptRead(LearningConceptRead):
    name: str
    subtitle: str | None
    short_description: str | None
    prompt_context: str
    lesson: str
    related_order_index: float | None = None
    repetitions: int | None = None

    @classmethod
    def from_concept(
        cls,
        concept: LearningConcept,
        related_order_index: float | None = None,
        repetitions: int | None = None,
    ) -> "EnrichedLearningConceptRead":
        version = concept.latest_version
        return cls(
            project_id=concept.project_id,
            group_id=concept.group_id,
            id=concept.id,
            flag_id=concept.flag_id,
            order_index=concept.order_index,
            linked_words=concept.linked_words,
            created_at=concept.created_at,
            updated_at=version.created_at,
            name=version.name,
            subtitle=version.subtitle,
            short_description=version.short_description,
            prompt_context=version.prompt_context,
            lesson=version.lesson,
            related_order_index=related_order_index,
            repetitions=repetitions,
        )


class LearningConceptWithContentRead(LearningConceptRead):
    group: ConceptGroupRead | None = None
    flag: ConceptFlagRead | None = None
    version_id: int
    name: str
    subtitle: str | None
    short_description: str | None
    prompt_context: str
    lesson: str

    @classmethod
    def from_concept(cls, concept: LearningConcept) -> "LearningConceptWithContentRead":
        group = ConceptGroupRead.model_validate(concept.group) if concept.group_id else None
        flag = ConceptFlagRead.model_validate(concept.flag) if concept.flag_id else None
        version = concept.latest_version

        return cls(
            group_id=concept.group_id,
            group=group,
            project_id=concept.project_id,
            id=concept.id,
            version_id=version.version_id,
            name=version.name,
            subtitle=version.subtitle,
            short_description=version.short_description,
            prompt_context=version.prompt_context,
            lesson=version.lesson,
            order_index=concept.order_index,
            linked_words=concept.linked_words,
            created_at=concept.created_at,
            updated_at=version.created_at,
            flag_id=concept.flag_id,
            flag=flag,
        )

    @classmethod
    def from_concept_old(cls, concept: LearningConcept) -> "LearningConceptWithContentRead":
        group = ConceptGroupRead.model_validate(concept.group) if concept.group_id else None
        flag = ConceptFlagRead.model_validate(concept.flag) if concept.flag_id else None
        version = concept.versions[0]

        return cls(
            group_id=concept.group_id,
            group=group,
            project_id=concept.project_id,
            id=concept.id,
            version_id=version.version_id,
            name=version.name,
            subtitle=version.subtitle,
            short_description=version.short_description,
            prompt_context=version.prompt_context,
            lesson=version.lesson,
            order_index=concept.order_index,
            linked_words=concept.linked_words,
            created_at=concept.created_at,
            updated_at=version.created_at,
            flag_id=concept.flag_id,
            flag=flag,
        )

    @classmethod
    def from_concept_and_version(
        cls, concept: LearningConcept, version: ConceptVersion
    ) -> "LearningConceptWithContentRead":
        group = ConceptGroupRead.model_validate(concept.group) if concept.group_id else None
        flag = ConceptFlagRead.model_validate(concept.flag) if concept.flag_id else None
        return cls(
            group_id=concept.group_id,
            group=group,
            project_id=concept.project_id,
            id=concept.id,
            version_id=version.version_id,
            name=version.name,
            subtitle=version.subtitle,
            short_description=version.short_description,
            prompt_context=version.prompt_context,
            lesson=version.lesson,
            order_index=concept.order_index,
            linked_words=concept.linked_words,
            created_at=concept.created_at,
            updated_at=version.created_at,
            flag_id=concept.flag_id,
            flag=flag,
        )


# ConceptVersion Schemas
class ConceptVersionBase(BaseModel):
    name: str = Field(..., max_length=255, min_length=1)
    subtitle: str | None = Field(None, max_length=255)
    short_description: str | None = None
    prompt_context: str
    lesson: str


class ConceptVersionCreate(ConceptVersionBase):
    learning_concept_id: UUID
    version_id: int


class ConceptVersionRead(ConceptVersionBase):
    model_config = ConfigDict(from_attributes=True)
    learning_concept_id: UUID
    version_id: int
    created_at: datetime
    updated_at: datetime


class ConceptVersionUpdate(BaseModel):
    name: str | None = Field(None, max_length=255)
    subtitle: str | None = Field(None, max_length=255)
    short_description: str | None = None
    prompt_context: str | None = None
    lesson: str | None = None
    model_config = ConfigDict(from_attributes=True, extra="ignore")


# AI Generation Schemas
class GenerateLessonResponse(BaseModel):
    """Response model for AI-generated lesson content"""

    lesson: str = Field(..., description="The generated lesson content in HTML format")
    description_snapshot: str = Field(..., description="Snapshot of the concept description used for generation")


# Export schemas for concept project
class ExportConceptBase(TypedDict):
    concept_name: str | None
    concept_subtitle: str | None
    concept_id: str
    concept_order: int
    description: str | None
    prompt: str | None
    linked_words: list[dict]


class ExportConcept(ExportConceptBase):
    lesson: str


class ExportConceptFormatted(ExportConceptBase):
    arabic_lesson: str
    transliterated_lesson: str
    arabic_lesson_no_html: str
    transliterated_lesson_no_html: str


class ExportConceptGroup(TypedDict):
    group_name: str
    group_id: str | None
    group_order: int
    concepts: list[ExportConcept | ExportConceptFormatted]
