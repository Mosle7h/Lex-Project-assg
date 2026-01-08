from uuid import UUID

from fastapi import APIRouter, Depends, status
from fastapi import Query

from aralects.models.learning_concept.schema import (
    ConceptVersionRead,
    GenerateLessonResponse,
    LearningConceptContentUpdate,
    LearningConceptFlagUpdate,
    LearningConceptGroupUpdate,
    LearningConceptRead,
    LearningConceptWithContentCreate,
    LearningConceptWithContentRead,
    LearningConceptUpdateWithOrderIndex,
    LearningConceptLinkedWordsUpdate,
    EnrichedLearningConceptRead,
)
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.learning_concept import LearningConceptService

router = APIRouter(prefix="/learning-concept", tags=["Learning Concepts"])


@router.post("")
async def create_concept(
    payload: LearningConceptWithContentCreate,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptWithContentRead]:
    concept = await concept_service.create_concept(session, payload)
    return SuccessResponse(data=concept)


@router.get("/{concept_id}/details")
async def get_concept(
    concept_id: UUID,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptWithContentRead]:
    concept = await concept_service.get_concept(session, concept_id)
    return SuccessResponse(data=concept)


@router.get("/{concept_id}/details-unoptimized")
async def get_concept_unoptimized(
    concept_id: UUID,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptWithContentRead]:
    concept = await concept_service.get_concept_unoptimized(session, concept_id)
    return SuccessResponse(data=concept)


@router.put("/{concept_id}/update-content")
async def update_concept_content(
    concept_id: UUID,
    payload: LearningConceptContentUpdate,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptWithContentRead]:
    concept = await concept_service.update_concept_content(session, concept_id, payload)
    return SuccessResponse(data=concept)


@router.put("/{concept_id}/update-group")
async def update_concept_group(
    concept_id: UUID,
    payload: LearningConceptGroupUpdate,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptRead]:
    concept = await concept_service.update_concept_group(session, concept_id, payload)
    return SuccessResponse(data=concept)


@router.put("/{concept_id}/update-flag")
async def update_concept_flag(
    concept_id: UUID,
    payload: LearningConceptFlagUpdate,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptRead]:
    concept = await concept_service.update_concept_flag(session, concept_id, payload)
    return SuccessResponse(data=concept)


@router.patch("/{concept_id}/order")
async def update_concept_order(
    concept_id: UUID,
    payload: LearningConceptUpdateWithOrderIndex,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptRead]:
    concept = await concept_service.update_concept_order_index(session, concept_id, payload)
    return SuccessResponse(data=concept)


@router.patch("/{concept_id}/linked-words")
async def update_concept_linked_words(
    concept_id: UUID,
    payload: LearningConceptLinkedWordsUpdate,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[LearningConceptRead]:
    concept = await concept_service.update_concept_linked_words(session, concept_id, payload)
    return SuccessResponse(data=concept)


@router.delete("/{concept_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_concept(
    concept_id: UUID,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> None:
    await concept_service.delete_concept(session, concept_id)


@router.post("/{concept_id}/generate-lesson")
async def generate_lesson(
    concept_id: UUID,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessResponse[GenerateLessonResponse]:
    """Generate AI lesson content for a concept using its name and description."""
    lesson_data = await concept_service.generate_lesson(session, concept_id)
    return SuccessResponse(data=lesson_data)


@router.get("/{concept_id}/versions")
async def get_versions(
    concept_id: UUID,
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessListResponse[ConceptVersionRead]:
    versions = await concept_service.get_versions(session, concept_id)
    return SuccessListResponse(data=versions)


@router.get("/concepts")
async def list_all_concepts(
    offset: int = Query(0, ge=0),
    # limit: int = Query(100, ge=1, le=500),
    session: AsyncSession = Depends(get_session),
    concept_service: LearningConceptService = Depends(),
) -> SuccessListResponse[EnrichedLearningConceptRead]:
    concepts = await concept_service.list_all_enriched(session, offset)
    return SuccessListResponse(data=concepts)
