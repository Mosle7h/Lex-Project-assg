from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, status

from aralects.models.language_phrase.schema import (
    PhraseFlagCreate,
    PhraseFlagRead,
    PhraseFlagUpdate,
)
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessResponse
from aralects.services.phrase_flag import PhraseFlagService

router = APIRouter(prefix="/phrase-flag", tags=["Language Phrases"])


@router.post("")
async def create_phrase_flag(
    flag_create: PhraseFlagCreate,
    session: AsyncSession = Depends(get_session),
    phrase_flag_service: PhraseFlagService = Depends(),
) -> SuccessResponse[PhraseFlagRead]:
    phrase_flag = await phrase_flag_service.create_phrase_flag(session, flag_create)
    return SuccessResponse(data=phrase_flag)


@router.put("/{flag_id}")
async def update_phrase_flag(
    flag_id: UUID,
    flag_name: Annotated[str, Body(max_length=255)],
    session: AsyncSession = Depends(get_session),
    phrase_flag_service: PhraseFlagService = Depends(),
) -> SuccessResponse[PhraseFlagRead]:
    phrase_flag = await phrase_flag_service.update_phrase_flag(session, flag_id, PhraseFlagUpdate(name=flag_name))
    return SuccessResponse(data=phrase_flag)


@router.delete("/{flag_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_phrase_flag(
    flag_id: UUID,
    session: AsyncSession = Depends(get_session),
    phrase_flag_service: PhraseFlagService = Depends(),
) -> None:
    await phrase_flag_service.delete_phrase_flag(session, flag_id)
