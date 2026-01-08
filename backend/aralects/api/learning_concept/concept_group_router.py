from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, status

from aralects.models.learning_concept.schema import (
    ConceptGroupCreate,
    ConceptGroupRead,
    ConceptGroupUpdate,
    EnrichedLearningConceptRead,
)
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.concept_group import ConceptGroupService

router = APIRouter(prefix="/concept-group", tags=["Learning Concepts"])


@router.post("")
async def create_concept_group(
    group_create: ConceptGroupCreate,
    session: Annotated[AsyncSession, Depends(get_session)],
    concept_group_service: Annotated[ConceptGroupService, Depends(ConceptGroupService)],
) -> SuccessResponse[ConceptGroupRead]:
    concept_group = await concept_group_service.create_concept_group(session, group_create)
    return SuccessResponse(data=concept_group)


@router.put("/{group_id}")
async def update_concept_group(
    group_id: UUID,
    group_name: Annotated[str, Body(max_length=255)],
    session: Annotated[AsyncSession, Depends(get_session)],
    concept_group_service: Annotated[ConceptGroupService, Depends(ConceptGroupService)],
) -> SuccessResponse[ConceptGroupRead]:
    concept_group = await concept_group_service.update_concept_group(
        session, group_id, ConceptGroupUpdate(name=group_name)
    )
    return SuccessResponse(data=concept_group)


@router.patch("/{group_id}/order")
async def update_concept_group_order_index(
    group_id: UUID,
    order_index: Annotated[float, Body()],
    session: Annotated[AsyncSession, Depends(get_session)],
    concept_group_service: Annotated[ConceptGroupService, Depends(ConceptGroupService)],
) -> SuccessResponse[ConceptGroupRead]:
    concept_group = await concept_group_service.update_concept_group(
        session, group_id, ConceptGroupUpdate(order_index=order_index)
    )
    return SuccessResponse(data=concept_group)


@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_concept_group(
    group_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    concept_group_service: Annotated[ConceptGroupService, Depends(ConceptGroupService)],
) -> None:
    await concept_group_service.delete_concept_group(session, group_id)


@router.get("/{group_id}/learning-concepts")
async def list_learning_concepts(
    group_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    concept_group_service: Annotated[ConceptGroupService, Depends(ConceptGroupService)],
) -> SuccessListResponse[EnrichedLearningConceptRead]:
    concepts = await concept_group_service.list_learning_concepts(session, group_id)
    return SuccessListResponse(data=concepts)
