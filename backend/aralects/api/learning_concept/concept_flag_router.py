from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, status

from aralects.models.learning_concept.schema import ConceptFlagRead, ConceptFlagCreate, ConceptFlagUpdate
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessResponse
from aralects.services.concept_flag import ConceptFlagService

router = APIRouter(prefix="/concept-flag", tags=["Learning Concepts"])

@router.post("")
async def create_concept_flag(
    flag_create: ConceptFlagCreate,
    session: AsyncSession = Depends(get_session),
    concept_flag_service: ConceptFlagService = Depends(),
) -> SuccessResponse[ConceptFlagRead]:
    concept_flag = await concept_flag_service.create_concept_flag(session, flag_create)
    return SuccessResponse(data=concept_flag)

@router.put("/{flag_id}")
async def update_concept_flag(
    flag_id: UUID,
    flag_name: Annotated[str, Body(max_length=255)],
    session: AsyncSession = Depends(get_session),
    concept_flag_service: ConceptFlagService = Depends(),
) -> SuccessResponse[ConceptFlagRead]:
    concept_flag = await concept_flag_service.update_concept_flag(
        session, flag_id, ConceptFlagUpdate(name=flag_name)
    )
    return SuccessResponse(data=concept_flag)

@router.delete("/{flag_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_concept_flag(
    flag_id: UUID,
    session: AsyncSession = Depends(get_session),
    concept_flag_service: ConceptFlagService = Depends(),
) -> None:
    await concept_flag_service.delete_concept_flag(session, flag_id)