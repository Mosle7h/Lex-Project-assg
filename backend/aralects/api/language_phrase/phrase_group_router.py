from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, status

from aralects.models.language_phrase.schema import (
    LanguagePhraseRead,
    PhraseGroupCreate,
    PhraseGroupRead,
    PhraseGroupUpdate,
)
from aralects.repositories.base import AsyncSession, get_session
from aralects.response_models import SuccessListResponse, SuccessResponse
from aralects.services.phrase_group import PhraseGroupService

router = APIRouter(prefix="/phrase-group", tags=["Language Phrases"])


@router.post("")
async def create_phrase_group(
    group_create: PhraseGroupCreate,
    session: AsyncSession = Depends(get_session),
    phrase_group_service: PhraseGroupService = Depends(),
) -> SuccessResponse[PhraseGroupRead]:
    phrase_group = await phrase_group_service.create_phrase_group(session, group_create)
    return SuccessResponse(data=phrase_group)


@router.put("/{group_id}")
async def update_phrase_group(
    group_id: UUID,
    group_name: Annotated[str, Body(max_length=255)],
    session: AsyncSession = Depends(get_session),
    phrase_group_service: PhraseGroupService = Depends(),
) -> SuccessResponse[PhraseGroupRead]:
    phrase_group = await phrase_group_service.update_phrase_group(session, group_id, PhraseGroupUpdate(name=group_name))
    return SuccessResponse(data=phrase_group)


@router.patch("/{group_id}/order")
async def update_phrase_group_order_index(
    group_id: UUID,
    order_index: Annotated[float, Body()],
    session: AsyncSession = Depends(get_session),
    phrase_group_service: PhraseGroupService = Depends(),
) -> SuccessResponse[PhraseGroupRead]:
    phrase_group = await phrase_group_service.update_phrase_group(
        session, group_id, PhraseGroupUpdate(order_index=order_index)
    )
    return SuccessResponse(data=phrase_group)


@router.delete("/{group_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_phrase_group(
    group_id: UUID,
    session: AsyncSession = Depends(get_session),
    phrase_group_service: PhraseGroupService = Depends(),
) -> None:
    await phrase_group_service.delete_phrase_group(session, group_id)


@router.get("/{group_id}/phrases")
async def list_phrases(
    group_id: UUID,
    session: AsyncSession = Depends(get_session),
    phrase_group_service: PhraseGroupService = Depends(),
) -> SuccessListResponse[LanguagePhraseRead]:
    phrases = await phrase_group_service.list_phrases(session, group_id)
    return SuccessListResponse(data=phrases)
