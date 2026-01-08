from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, status

from aralects.models.sentences.schema import SentenceFlagCreate, SentenceFlagNameUpdate, SentenceFlagRead
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessResponse
from aralects.services.sentence_flag import SentenceFlagService

router = APIRouter(prefix="/sentence-flag", tags=["Sentences"])


@router.post("")
async def create_sentence_flag(
    flag_create: SentenceFlagCreate,
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_flag_service: Annotated[SentenceFlagService, Depends()],
) -> SuccessResponse[SentenceFlagRead]:
    sentence_flag = await sentence_flag_service.create_sentence_flag(session, flag_create)
    return SuccessResponse(data=sentence_flag)


@router.put("/{flag_id}")
async def update_sentence_flag(
    flag_id: UUID,
    flag_name: Annotated[str, Body(max_length=255)],
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_flag_service: Annotated[SentenceFlagService, Depends()],
) -> SuccessResponse[SentenceFlagRead]:
    sentence_flag = await sentence_flag_service.update_sentence_flag(
        session, flag_id, SentenceFlagNameUpdate(name=flag_name)
    )
    return SuccessResponse(data=sentence_flag)


@router.delete("/{flag_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sentence_flag(
    flag_id: UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
    sentence_flag_service: Annotated[SentenceFlagService, Depends()],
) -> None:
    await sentence_flag_service.delete_sentence_flag(session, flag_id)
